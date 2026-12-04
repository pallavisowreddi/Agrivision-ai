from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import torch
from PIL import Image

from .architecture import AgricultureVisionUNet


def load_rgb_nir(path: Path, image_size: int) -> torch.Tensor:
    image = Image.open(path).convert("RGB")
    resized = image.resize((image_size, image_size), Image.Resampling.BILINEAR)
    rgb = np.asarray(resized, dtype=np.float32) / 255.0
    nir = np.asarray(resized.convert("L"), dtype=np.float32) / 255.0
    return torch.from_numpy(np.concatenate((rgb.transpose(2, 0, 1), nir[None, ...]), axis=0)).unsqueeze(0)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", type=Path, default=Path("backend/models/field_segmentation_v1.pth"))
    parser.add_argument("--image", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda"), default="auto")
    args = parser.parse_args()
    if not args.checkpoint.is_file():
        raise SystemExit(f"checkpoint not found: {args.checkpoint}")
    device = torch.device("cuda" if args.device == "cuda" or (args.device == "auto" and torch.cuda.is_available()) else "cpu")
    checkpoint = torch.load(args.checkpoint, map_location=device, weights_only=False)
    model = AgricultureVisionUNet(in_channels=checkpoint["in_channels"], out_channels=checkpoint["num_classes"]).to(device)
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()
    with torch.no_grad():
        mask = (torch.sigmoid(model(load_rgb_nir(args.image, checkpoint.get("image_size", 512)).to(device))) >= 0.5).squeeze(0).cpu().numpy().astype("uint8")
    encoded = np.zeros(mask.shape[1:], dtype="uint8")
    for class_index in range(mask.shape[0]):
        encoded[mask[class_index] > 0] = class_index + 1
    Image.fromarray(encoded, mode="L").save(args.output)
    print(f"saved prediction mask: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())