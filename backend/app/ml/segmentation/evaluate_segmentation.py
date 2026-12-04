from __future__ import annotations

import argparse
from pathlib import Path

import torch
from torch.utils.data import DataLoader
from tqdm import tqdm

from .architecture import AgricultureVisionUNet
from .dataset import AgricultureVisionDataset, default_dataset_root, validate_dataset
from .metrics import compute_segmentation_metrics


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-root", type=Path, default=default_dataset_root())
    parser.add_argument("--checkpoint", type=Path, default=Path("backend/models/field_segmentation_v1.pth"))
    parser.add_argument("--split", choices=("train", "val"), default="val")
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda"), default="auto")
    args = parser.parse_args()
    errors = validate_dataset(args.data_root)
    if errors:
        raise SystemExit("Dataset validation failed:\n" + "\n".join(f"- {error}" for error in errors))
    if not args.checkpoint.is_file():
        raise SystemExit(f"checkpoint not found: {args.checkpoint}")
    device = torch.device("cuda" if args.device == "cuda" or (args.device == "auto" and torch.cuda.is_available()) else "cpu")
    checkpoint = torch.load(args.checkpoint, map_location=device, weights_only=False)
    model = AgricultureVisionUNet(in_channels=checkpoint["in_channels"], out_channels=checkpoint["num_classes"]).to(device)
    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()
    dataset = AgricultureVisionDataset(args.data_root, args.split, checkpoint.get("image_size", 512))
    loader = DataLoader(dataset, batch_size=args.batch_size, shuffle=False, num_workers=0)
    totals = {name: 0.0 for name in ("mIoU", "dice", "precision", "recall")}
    count = 0
    with torch.no_grad():
        for batch in tqdm(loader):
            logits = model(batch["image"].to(device))
            predictions = (torch.sigmoid(logits).cpu().numpy() >= 0.5).astype("uint8")
            targets = batch["labels"].numpy().astype("uint8")
            valid = batch["valid"].numpy().astype("uint8")
            result = compute_segmentation_metrics(predictions, targets, valid)
            for name, value in result.items():
                totals[name] += value
            count += 1
    print({name: round(value / max(1, count), 4) for name, value in totals.items()})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())