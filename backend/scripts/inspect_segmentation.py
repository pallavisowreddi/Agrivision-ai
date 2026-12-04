"""Scratch validation harness for the deterministic segmentation rule set.

Run from the repository root:
    python backend/scripts/inspect_segmentation.py [image ...]

It prints the measured coverage/confidence/feature values for each image so the thresholds in
``app.ml.segmentation.weak_labels`` can be reviewed against real drone/aerial imagery.
"""

from __future__ import annotations

import glob
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ml.segmentation.weak_labels import class_coverage, segment_rgb  # noqa: E402


def main() -> int:
    arguments = sys.argv[1:]
    sample_size = 0
    if arguments and arguments[0].startswith("--av"):
        sample_size = int(arguments[1]) if len(arguments) > 1 else 8
        arguments = []
    if sample_size:
        root = Path(r"C:\AgricultureVision2021\official_supervised\val\images\rgb")
        tiles = sorted(root.glob("*.jpg"))
        if not tiles:
            print(f"no Agriculture-Vision tiles found under {root}")
            return 1
        step = max(1, len(tiles) // sample_size)
        arguments = [str(path) for path in tiles[::step][:sample_size]]
    if not arguments:
        arguments = sorted(glob.glob(str(Path("test_images/crop_fields/*.png"))))
    for name in arguments:
        path = Path(name)
        if not path.is_file():
            continue
        image = np.asarray(Image.open(path).convert("RGB"))
        started = time.perf_counter()
        result = segment_rgb(image)
        elapsed = time.perf_counter() - started
        print(f"\n== {path.name}  shape={image.shape}  {elapsed:.2f}s")
        print(f"   health={result['health_score']} risk={result['risk_percentage']} "
              f"occlusion={result['occlusion_percentage']} vegetationIndex={result['vegetation_index']}")
        print(f"   coverage%  {class_coverage(result['masks'])}")
        print(f"   confidence {result['confidences']}")
        print(f"   features   {result['features']}")
        print(f"   grid       {result['grid_health']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
