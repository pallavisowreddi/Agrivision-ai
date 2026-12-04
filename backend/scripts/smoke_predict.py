"""Manual smoke test for the segmentation engine response contract.

    python backend/scripts/smoke_predict.py [image]
"""

from __future__ import annotations

import glob
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ml.segmentation.model import AgricultureVisionSegmentationEngine  # noqa: E402


def main() -> int:
    arguments = sys.argv[1:] or sorted(glob.glob("test_images/crop_fields/*.png"))[:1]
    if not arguments:
        print("no input images found")
        return 1
    engine = AgricultureVisionSegmentationEngine()
    print(json.dumps(engine.status(), indent=2)[:1200])
    for name in arguments:
        payload = engine.predict(Path(name).read_bytes(), total_area_ha=12.5)
        overlay = payload.pop("maskOverlayPng")
        payload.pop("engineStatus", None)
        print(f"\n== {name} overlay_bytes={len(overlay)}")
        print(json.dumps(payload, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
