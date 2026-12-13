#!/usr/bin/env python3
"""
Все пять шотов параллаксом подряд, затем при желании — сборка MP4 с голосом, субтитрами и логотипом.

  python scripts/parallax/render_film.py --layers film/layers --out film/shots
  node scripts/assemble-ai-film.mjs --shots film/shots --audio voice.wav --logo logo_white.png --campaign ролик

film/layers/01 … 05 — папки со слоями шотов (имена файлов как в film/scenes/NN.json).
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--layers", default=str(ROOT / "film" / "layers"))
    ap.add_argument("--scenes", default=str(ROOT / "film" / "scenes"))
    ap.add_argument("--out", default=str(ROOT / "film" / "shots"))
    ap.add_argument("--only", help="номер шота, например 3")
    args = ap.parse_args()
    scenes = sorted(Path(args.scenes).glob("[0-9][0-9].json"))
    if args.only:
        scenes = [s for s in scenes if int(s.stem) == int(args.only)]
    out = Path(args.out)
    for scene in scenes:
        cmd = [sys.executable, str(HERE / "render_shot.py"), "--scene", str(scene),
               "--layers", str(Path(args.layers) / scene.stem),
               "--out", str(out / f"{scene.stem}.mp4"),
               "--preview", str(out / "preview" / f"{scene.stem}.png")]
        if subprocess.call(cmd) != 0:
            sys.exit(f"Шот {scene.stem} не отрендерился")
    print(f"Готово. Превью: {out / 'preview'}")


if __name__ == "__main__":
    main()
