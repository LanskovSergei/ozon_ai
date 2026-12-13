#!/usr/bin/env python3
"""
2.5D-параллакс одного шота AI-ролика: прозрачные слои Nano Banana → MP4 1080×1920, 30 fps.

Идея из maobao-ai/banana3-25d-parallax (MIT): картинка не перерисовывается моделью,
а режется на слои по глубине; камера двигается, слои расходятся с параллаксом.
Пиксели стилла остаются как есть, поэтому лица и руки не плывут.

Сверх параллакса здесь есть то, что нужно сценарию:
- ключи слоя: сдвиг, масштаб, поворот вокруг опорной точки, прозрачность
  (палочка взмахивает от руки, купол вырастает, символы летят к куполу);
- эффекты: искры на кончике палочки, осколки при ударе о купол, вспышка купола.

Запуск:
  python scripts/parallax/render_shot.py --scene film/scenes/03.json --layers film/layers/03 --out film/shots/03.mp4
Длительность шота берётся из src/shared/aiFilm.ts (тот же сценарий, что у плагина и сборщика).
"""
from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

W, H, FPS = 1080, 1920, 30
ROOT = Path(__file__).resolve().parents[2]

BRAND = {
    "blue": (255, 90, 0),        # BGR #005AFF
    "blueLight": (255, 130, 60),
    "blueCalm": (255, 230, 215),
    "pink": (120, 0, 255),       # #FF0078
    "lime": (80, 240, 155),      # #9BF050
    "white": (255, 255, 255),
}


# ---------- сценарий ----------

def load_film() -> dict:
    src = (ROOT / "src" / "shared" / "aiFilm.ts").read_text(encoding="utf-8")
    marker = "export const AI_FILM_JSON = `"
    start = src.index(marker) + len(marker)
    end = src.index("`;", start)
    return json.loads(src[start:end])


def shot_duration(index: int) -> float:
    for shot in load_film()["shots"]:
        if int(shot["index"]) == index:
            return float(shot["durationSec"])
    raise SystemExit(f"В сценарии нет шота {index}")


# ---------- кривые ----------

def ease(u: float, kind: str = "inOut") -> float:
    u = min(1.0, max(0.0, u))
    if kind == "linear":
        return u
    if kind == "out":
        return 1 - (1 - u) ** 3
    if kind == "in":
        return u ** 3
    if kind == "back":  # лёгкий перелёт, для купола и палочки
        c1, c3 = 1.70158, 2.70158
        return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2
    return 3 * u * u - 2 * u * u * u


def keyed(keys: list | float | int | None, t: float, default: float) -> float:
    """keys: число или [[t, value, ease?], ...] по секундам шота."""
    if keys is None:
        return default
    if isinstance(keys, (int, float)):
        return float(keys)
    pts = sorted(keys, key=lambda k: k[0])
    if t <= pts[0][0]:
        return float(pts[0][1])
    for a, b in zip(pts, pts[1:]):
        if t <= b[0]:
            span = max(1e-6, b[0] - a[0])
            kind = b[2] if len(b) > 2 else "inOut"
            return float(a[1]) + (float(b[1]) - float(a[1])) * ease((t - a[0]) / span, kind)
    return float(pts[-1][1])


# ---------- слои ----------

def load_rgba(path: Path) -> np.ndarray:
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img is None:
        raise SystemExit(f"Не читается слой {path}")
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGRA)
    elif img.shape[2] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    # Слой приводится к кадру 9:16 «cover», как стилл.
    h, w = img.shape[:2]
    s = max(W / w, H / h)
    img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    h, w = img.shape[:2]
    x0, y0 = (w - W) // 2, (h - H) // 2
    img = img[y0:y0 + H, x0:x0 + W]
    f = img.astype(np.float32) / 255.0
    f[..., :3] *= f[..., 3:4]  # premultiplied: края не дают тёмной каймы
    return f


def layer_matrix(layer: dict, cam: dict, t: float) -> np.ndarray:
    """Аффинная матрица слоя: параллакс камеры по глубине + ключи самого слоя."""
    depth = float(layer.get("depth", 1.0))  # 0 — бесконечность, 1 — плоскость фокуса, >1 — ближе
    zoom = keyed(cam.get("zoom"), t, 1.0)
    pan_x = keyed(cam.get("x"), t, 0.0)
    pan_y = keyed(cam.get("y"), t, 0.0)
    roll = keyed(cam.get("roll"), t, 0.0)
    # Ближние слои сильнее реагируют на наезд и сдвиг камеры.
    # Запас по краям: при сдвиге и наезде камеры не открывается пустота за кадром.
    s_cam = (1.0 + (zoom - 1.0) * depth) * float(cam.get("overscan", 1.06))
    dx_cam = -pan_x * depth
    dy_cam = -pan_y * depth

    rot = keyed(layer.get("rot"), t, 0.0)
    ox = keyed(layer.get("x"), t, 0.0)
    oy = keyed(layer.get("y"), t, 0.0)
    px, py = layer.get("pivot", [W / 2, H / 2])

    # Поворот и масштаб слоя вокруг его опорной точки, затем сдвиг.
    m = cv2.getRotationMatrix2D((float(px), float(py)), -rot, keyed(layer.get("scale"), t, 1.0))
    m[0, 2] += ox
    m[1, 2] += oy
    # Камера: масштаб от центра кадра и сдвиг.
    cam_m = cv2.getRotationMatrix2D((W / 2, H / 2), -roll * depth, s_cam)
    cam_m[0, 2] += dx_cam
    cam_m[1, 2] += dy_cam
    a = np.vstack([m, [0, 0, 1]])
    b = np.vstack([cam_m, [0, 0, 1]])
    return (b @ a)[:2]


def over(dst: np.ndarray, src: np.ndarray, opacity: float) -> None:
    a = src[..., 3:4] * opacity
    dst[..., :3] = src[..., :3] * opacity + dst[..., :3] * (1.0 - a)


# ---------- эффекты ----------

class Shards:
    """Осколки при ударе символа о купол: короткий разлёт с гравитацией и затуханием."""

    def __init__(self, at: float, x: float, y: float, color: str, count: int = 26, seed: int = 1):
        rng = np.random.default_rng(seed)
        self.at, self.x, self.y = at, x, y
        self.color = BRAND.get(color, BRAND["white"])
        ang = rng.uniform(math.pi * 0.9, math.pi * 2.1, count)  # разлёт наружу от купола, в стороны и вверх
        spd = rng.uniform(320, 900, count)
        self.vx, self.vy = np.cos(ang) * spd, np.sin(ang) * spd
        self.size = rng.uniform(14, 34, count)
        self.spin = rng.uniform(-8, 8, count)

    def draw(self, canvas: np.ndarray, t: float) -> None:
        dt = t - self.at
        if dt < 0 or dt > 0.7:
            return
        fade = 1.0 - dt / 0.7
        overlay = np.zeros((H, W, 3), np.float32)
        mask = np.zeros((H, W), np.float32)
        for i in range(len(self.vx)):
            cx = self.x + self.vx[i] * dt
            cy = self.y + self.vy[i] * dt + 900 * dt * dt
            r = self.size[i] * (0.6 + 0.4 * fade)
            a = self.spin[i] * dt
            pts = np.array([[cx + r * math.cos(a + k * 2.1), cy + r * math.sin(a + k * 2.1)] for k in range(3)], np.int32)
            cv2.fillConvexPoly(overlay, pts, [c / 255.0 for c in self.color], lineType=cv2.LINE_AA)
            cv2.fillConvexPoly(mask, pts, 1.0, lineType=cv2.LINE_AA)
        a = (mask * fade)[..., None]
        canvas[..., :3] = overlay * a + canvas[..., :3] * (1 - a)


class Sparks:
    """Мягкие искры на кончике палочки: светящиеся точки, всплывают и гаснут."""

    def __init__(self, start: float, end: float, x, y, color: str = "lime", seed: int = 2, follow=None):
        self.start, self.end = start, end
        self.x, self.y = x, y  # число или ключи
        self.follow = follow  # (spec слоя, точка в слое): искры идут за кончиком палочки
        self.color = np.array(BRAND.get(color, BRAND["lime"]), np.float32) / 255.0
        self.rng = np.random.default_rng(seed)
        self.parts: list[tuple[float, float, float, float, float]] = []

    def draw(self, canvas: np.ndarray, t: float) -> None:
        if self.start <= t <= self.end:
            if self.follow:
                spec, cam, (fx, fy) = self.follow
                m = layer_matrix(spec, cam, t)
                x, y = m[0, 0] * fx + m[0, 1] * fy + m[0, 2], m[1, 0] * fx + m[1, 1] * fy + m[1, 2]
            else:
                x, y = keyed(self.x, t, 0), keyed(self.y, t, 0)
            for _ in range(3):
                self.parts.append((t, x, y, self.rng.uniform(-120, 120), self.rng.uniform(-260, -60)))
        glow = np.zeros((H, W), np.float32)
        alive = []
        for born, x, y, vx, vy in self.parts:
            dt = t - born
            if dt > 0.6:
                continue
            alive.append((born, x, y, vx, vy))
            cx, cy = int(x + vx * dt), int(y + vy * dt)
            cv2.circle(glow, (cx, cy), int(10 * (1 - dt / 0.6)) + 2, 1.0 - dt / 0.6, -1, cv2.LINE_AA)
        self.parts = alive
        glow = cv2.GaussianBlur(glow, (0, 0), 6) * 2.2 + cv2.GaussianBlur(glow, (0, 0), 1.5)
        a = np.clip(glow, 0, 1)[..., None]
        canvas[..., :3] = self.color * a + canvas[..., :3] * (1 - a)


class Flash:
    """Вспышка купола в момент удара: светлый ореол по маске слоя купола."""

    def __init__(self, times: list[float], layer: str, color: str = "blueLight"):
        self.times, self.layer = times, layer
        self.color = np.array(BRAND.get(color, BRAND["blueLight"]), np.float32) / 255.0

    def strength(self, t: float) -> float:
        return max([math.exp(-((t - at) / 0.08) ** 2) for at in self.times] + [0.0])


# ---------- рендер ----------

def render(scene_path: Path, layers_dir: Path, out: Path, preview: Path | None) -> None:
    scene = json.loads(scene_path.read_text(encoding="utf-8"))
    index = int(scene["shot"])
    duration = float(scene.get("durationSec") or shot_duration(index))
    frames = round(duration * FPS)
    cam = scene.get("camera", {})

    layers = []
    for spec in scene["layers"]:
        path = layers_dir / spec["file"]
        if not path.exists():
            raise SystemExit(f"Нет слоя {path}. Сначала нарежьте стилл на слои (film/LAYERS.md).")
        layers.append((spec, load_rgba(path)))

    fx_list = []
    flashes = []
    for fx in scene.get("fx", []):
        if fx["type"] == "shards":
            fx_list.append(Shards(fx["at"], fx["x"], fx["y"], fx.get("color", "white"), fx.get("count", 26), fx.get("seed", 1)))
        elif fx["type"] == "sparks":
            follow = None
            if "follow" in fx:
                spec = next(sp for sp, _ in layers if sp["file"] == fx["follow"]["layer"])
                follow = (spec, cam, fx["follow"]["point"])
            fx_list.append(Sparks(fx["start"], fx["end"], fx.get("x", 0), fx.get("y", 0), fx.get("color", "lime"), fx.get("seed", 2), follow))
        elif fx["type"] == "flash":
            flashes.append(Flash(fx["times"], fx["layer"], fx.get("color", "blueLight")))

    if not shutil.which("ffmpeg"):
        raise SystemExit("Нужен ffmpeg в PATH")
    out.parent.mkdir(parents=True, exist_ok=True)
    proc = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
         "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", str(out)],
        stdin=subprocess.PIPE,
    )
    bg = np.array(BRAND.get(scene.get("background", "blueCalm"), BRAND["blueCalm"]), np.float32) / 255.0
    picks = {round(frames * k) for k in (0.0, 0.5, 0.99)}
    previews = []
    for f in range(frames):
        t = f / FPS
        canvas = np.empty((H, W, 4), np.float32)
        canvas[..., :3] = bg
        canvas[..., 3] = 1.0
        for spec, img in layers:
            opacity = keyed(spec.get("opacity"), t, 1.0)
            if opacity <= 0.001:
                continue
            m = layer_matrix(spec, cam, t)
            warped = cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
            for fl in flashes:
                if fl.layer == spec["file"]:
                    k = fl.strength(t)
                    if k > 0.01:
                        glow = cv2.GaussianBlur(warped[..., 3], (0, 0), 18) * k
                        a = np.clip(glow, 0, 1)[..., None] * 0.8
                        warped[..., :3] = fl.color * a * warped[..., 3:4] + warped[..., :3] * (1 - a * 0.5)
                        warped[..., 3] = np.maximum(warped[..., 3], np.clip(glow * 0.5, 0, 1))
                        warped[..., :3] = np.maximum(warped[..., :3], fl.color * np.clip(glow * 0.5, 0, 1)[..., None])
            over(canvas, warped, opacity)
        for fx in fx_list:
            fx.draw(canvas, t)
        frame = np.clip(canvas[..., :3] * 255.0 + 0.5, 0, 255).astype(np.uint8)
        proc.stdin.write(frame.tobytes())
        if f in picks:
            previews.append(cv2.resize(frame, (W // 3, H // 3), interpolation=cv2.INTER_AREA))
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit("ffmpeg не записал шот")
    if preview and previews:
        preview.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(preview), np.hstack(previews))
    print(f"Шот {index:02d}: {out} · {duration:.2f} с · {frames} кадров")


def main() -> None:
    ap = argparse.ArgumentParser(description="2.5D-параллакс шота AI-ролика из прозрачных слоёв.")
    ap.add_argument("--scene", required=True, help="film/scenes/NN.json")
    ap.add_argument("--layers", required=True, help="папка со слоями шота (PNG с прозрачностью)")
    ap.add_argument("--out", required=True, help="куда писать NN.mp4")
    ap.add_argument("--preview", help="PNG с тремя кадрами шота для проверки")
    args = ap.parse_args()
    render(Path(args.scene), Path(args.layers), Path(args.out), Path(args.preview) if args.preview else None)


if __name__ == "__main__":
    if not re.match(r"^3\.(1[0-9]|[2-9][0-9])", sys.version.split()[0]):
        sys.exit("Нужен Python 3.10+")
    main()
