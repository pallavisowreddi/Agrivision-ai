from __future__ import annotations

import argparse
from pathlib import Path

import torch
from torch import nn
from torch.utils.data import DataLoader
from tqdm import tqdm

from .architecture import ARCHITECTURE_NAME, CLASS_NAMES, NUM_CLASSES, AgricultureVisionUNet
from .dataset import AgricultureVisionDataset, default_dataset_root, validate_dataset


def masked_loss(logits, targets, valid):
    valid = valid.unsqueeze(1)
    bce = nn.functional.binary_cross_entropy_with_logits(logits, targets, reduction="none")
    bce = (bce * valid).sum() / valid.sum().clamp_min(1)
    probabilities = torch.sigmoid(logits)
    intersection = (probabilities * targets * valid).sum(dim=(0, 2, 3))
    denominator = ((probabilities + targets) * valid).sum(dim=(0, 2, 3))
    dice = 1 - ((2 * intersection + 1) / (denominator + 1)).mean()
    return bce + dice


def run_epoch(model, loader, optimizer, device):
    training = optimizer is not None
    model.train(training)
    total = 0.0
    for batch in tqdm(loader, leave=False):
        images = batch["image"].to(device)
        labels = batch["labels"].to(device)
        valid = batch["valid"].to(device)
        with torch.set_grad_enabled(training):
            loss = masked_loss(model(images), labels, valid)
            if training:
                optimizer.zero_grad(set_to_none=True)
                loss.backward()
                optimizer.step()
        total += loss.item()
    return total / max(1, len(loader))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-root", type=Path, default=default_dataset_root())
    parser.add_argument("--output", type=Path, default=Path("backend/models/field_segmentation_v1.pth"))
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--image-size", type=int, default=512)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda"), default="auto")
    args = parser.parse_args()
    errors = validate_dataset(args.data_root)
    if errors:
        raise SystemExit("Dataset validation failed:\n" + "\n".join(f"- {error}" for error in errors))
    device = torch.device("cuda" if args.device == "cuda" or (args.device == "auto" and torch.cuda.is_available()) else "cpu")
    train_set = AgricultureVisionDataset(args.data_root, "train", args.image_size, augment=True)
    val_set = AgricultureVisionDataset(args.data_root, "val", args.image_size)
    train_loader = DataLoader(train_set, batch_size=args.batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(val_set, batch_size=args.batch_size, shuffle=False, num_workers=0)
    model = AgricultureVisionUNet().to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)
    best_val = float("inf")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    for epoch in range(1, args.epochs + 1):
        train_loss = run_epoch(model, train_loader, optimizer, device)
        val_loss = run_epoch(model, val_loader, None, device)
        print(f"epoch={epoch} train_loss={train_loss:.5f} val_loss={val_loss:.5f}")
        if val_loss < best_val:
            best_val = val_loss
            torch.save({
                "architecture": ARCHITECTURE_NAME,
                "in_channels": 4,
                "num_classes": NUM_CLASSES,
                "classes": CLASS_NAMES,
                "image_size": args.image_size,
                "label_source": "official_agriculture_vision_2021_supervised",
                "trained_at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(),
                "best_validation_loss": best_val,
                "model_state_dict": model.state_dict(),
            }, args.output)
    print(f"saved checkpoint: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())