#!/usr/bin/env python3
"""
Тестовые слои для проверки параллакса без стиллов Nano Banana.
Это простые фигуры в цветах бренда, не рекламная картинка: только чтобы увидеть движение камеры,
взмах палочки, рост купола и удары о купол.

  python scripts/parallax/make_demo_layers.py --out film/demo-layers
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np

W, H = 1080, 1920
BLUE, LIGHT, CALM = (255, 90, 0), (255, 130, 60), (255, 230, 215)
PINK, LIME, SKIN, WOOD = (120, 0, 255), (80, 240, 155), (170, 195, 235), (90, 140, 190)


def blank() -> np.ndarray:
    return np.zeros((H, W, 4), np.uint8)


def put(img, fn, color, *args):
    """Последний аргумент — толщина (-1 — заливка); цвет встаёт перед ней, как ждёт OpenCV."""
    fn(img, *args[:-1], (*color, 255), int(args[-1]), lineType=cv2.LINE_AA)


def room() -> np.ndarray:
    img = np.zeros((H, W, 4), np.uint8)
    img[..., :3] = (245, 245, 250)
    img[..., 3] = 255
    put(img, cv2.rectangle, (240, 225, 205), (120, 260), (520, 980), -1)   # окно
    put(img, cv2.rectangle, (255, 255, 255), (150, 290), (490, 950), 18)
    put(img, cv2.rectangle, (225, 230, 235), (0, 1500), (W, H), -1)          # пол
    put(img, cv2.rectangle, CALM, (700, 420), (980, 700), -1)               # картина на стене
    return img


def heroine(x=540, y=980, scale=1.0, face=False) -> np.ndarray:
    img = blank()
    s = scale
    put(img, cv2.ellipse, BLUE, (x, int(y + 330 * s)), (int(230 * s), int(330 * s)), 0, 180, 360, -1)  # свитер
    put(img, cv2.rectangle, BLUE, (int(x - 230 * s), int(y + 320 * s)), (int(x + 230 * s), int(y + 640 * s)), -1)
    put(img, cv2.circle, SKIN, (x, int(y - 40 * s)), int(130 * s), -1)                                 # голова
    put(img, cv2.ellipse, (60, 80, 130), (x, int(y - 90 * s)), (int(150 * s), int(120 * s)), 0, 180, 360, -1)  # волосы
    if face:
        put(img, cv2.circle, (60, 60, 60), (int(x - 45 * s), int(y - 40 * s)), int(10 * s), -1)
        put(img, cv2.circle, (60, 60, 60), (int(x + 45 * s), int(y - 40 * s)), int(10 * s), -1)
        put(img, cv2.ellipse, (80, 80, 200), (x, int(y + 10 * s)), (int(50 * s), int(30 * s)), 0, 10, 170, int(8 * s))
    return img


def money(x=700, y=1300, n=5) -> np.ndarray:
    img = blank()
    for i in range(n):
        put(img, cv2.rectangle, LIME if i % 2 == 0 else (110, 225, 175), (x - 120, y - i * 34), (x + 120, y - i * 34 + 50), -1)
    return img


def note(x=700, y=1300 - 5 * 34) -> np.ndarray:
    img = blank()
    put(img, cv2.rectangle, LIME, (x - 120, y), (x + 120, y + 50), -1)
    return img


def wand() -> np.ndarray:
    img = blank()
    put(img, cv2.circle, SKIN, (620, 1150), 60, -1)               # рука
    put(img, cv2.line, WOOD, (620, 1150), (620, 760), 22)         # палочка вверх от руки
    put(img, cv2.circle, PINK, (620, 760), 20, -1)                # кончик
    return img


def dome(cx=540, cy=1560, rx=470, ry=820) -> np.ndarray:
    img = blank()
    glass = blank()
    cv2.ellipse(glass, (cx, cy), (rx, ry), 0, 180, 360, (255, 200, 140, 70), -1, cv2.LINE_AA)
    cv2.ellipse(glass, (cx, cy), (rx, ry), 0, 180, 360, (255, 120, 30, 230), 14, cv2.LINE_AA)
    cv2.ellipse(glass, (cx - 150, cy - 520), (90, 200), -25, 0, 360, (255, 255, 255, 110), -1, cv2.LINE_AA)  # блик
    img[:] = glass
    return img


def symbol(kind: str, x: int, y: int) -> np.ndarray:
    img = blank()
    k = 1.6
    if kind == "bolt":
        pts = np.array([[x + k * dx, y + k * dy] for dx, dy in [(-20, -90), (40, -90), (5, -10), (45, -10), (-35, 100), (-5, 15), (-45, 15)]], np.int32)
        cv2.fillPoly(img, [pts], (*LIME, 255), cv2.LINE_AA)
    elif kind == "phone":
        put(img, cv2.rectangle, PINK, (x - 85, y - 150), (x + 85, y + 150), -1)
        put(img, cv2.rectangle, (255, 255, 255), (x - 62, y - 110), (x + 62, y + 95), -1)
    else:
        put(img, cv2.ellipse, LIME, (x, y), (170, 110), 0, 0, 360, -1)
        pts = np.array([[x - 60, y + 40], [x - 90, y + 110], [x - 10, y + 60]], np.int32)
        cv2.fillPoly(img, [pts], (*LIME, 255), cv2.LINE_AA)
    return img


def blue_bg() -> np.ndarray:
    img = np.zeros((H, W, 4), np.uint8)
    grad = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    for c, (a, b) in enumerate(zip((255, 90, 0), (255, 150, 80))):
        img[..., c] = (a * (1 - grad) + b * grad).astype(np.uint8)
    img[..., 3] = 255
    return img


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    out = Path(ap.parse_args().out)
    shots = {
        "01": {"bg.png": room(), "heroine.png": heroine(), "money.png": money(), "note.png": note()},
        "02": {"bg.png": room(), "heroine.png": heroine(scale=1.3, y=1100), "wand.png": wand()},
        "03": {"bg.png": room(), "heroine.png": heroine(y=1000), "money.png": money(), "dome.png": dome()},
        "04": {"bg.png": room(), "inside.png": cv2.add(heroine(scale=0.8, y=1150), money(700, 1450)), "dome.png": dome(540, 1560, 470, 900),
               "bolt.png": symbol("bolt", 300, 620), "phone.png": symbol("phone", 820, 700), "bubble.png": symbol("bubble", 280, 1020)},
        "05": {"bg.png": blue_bg(), "heroine.png": heroine(x=640, y=820, scale=1.8, face=True)},
    }
    for shot, layers in shots.items():
        d = out / shot
        d.mkdir(parents=True, exist_ok=True)
        for name, img in layers.items():
            cv2.imwrite(str(d / name), img)
    print(f"Тестовые слои: {out}")


if __name__ == "__main__":
    main()
