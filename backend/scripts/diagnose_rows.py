"""Diagnostic: print the row-lattice periodicity score for real images.

Reports the two candidate profiles' spectral concentration so
``weak_labels.ROW_PERIODICITY_MIN`` can be set from measured data instead of a guess.
"""

from __future__ import annotations

import glob
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ml.segmentation.weak_labels import (  # noqa: E402
    _periodicity,
    _rotate,
    estimate_row_orientation,
    extract_features,
    prepare_rgb,
    resize_for_work,
    _thresholds,
)


def report(name: str, image: np.ndarray) -> None:
    rgb, _ = resize_for_work(prepare_rgb(image))
    features = extract_features(rgb)
    limits = _thresholds(features)
    vegetation = features["exg"] > limits["veg"]
    angle = estimate_row_orientation(vegetation)
    rotated = _rotate(vegetation, angle)
    column_score, column_period = _periodicity(rotated.mean(axis=0).astype(np.float32))
    row_score, row_period = _periodicity(rotated.mean(axis=1).astype(np.float32))
    print(
        f"{name[:46]:48s} veg={vegetation.mean():.3f} angle={angle:7.1f} "
        f"col={column_score:.3f}/{column_period:6.1f} row={row_score:.3f}/{row_period:6.1f}"
    )


def main() -> int:
    arguments = sys.argv[1:]
    if arguments and arguments[0] == "--av":
        count = int(arguments[1]) if len(arguments) > 1 else 12
        tiles = sorted(Path(r"C:\AgricultureVision2021\official_supervised\val\images\rgb").glob("*.jpg"))
        step = max(1, len(tiles) // count)
        for path in tiles[::step][:count]:
            report(path.name, np.asarray(Image.open(path).convert("RGB")))
    else:
        for name in arguments or sorted(glob.glob("test_images/crop_fields/*.png")):
            path = Path(name)
            if path.is_file():
                report(path.name, np.asarray(Image.open(path).convert("RGB")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
