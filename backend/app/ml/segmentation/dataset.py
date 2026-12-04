from __future__ import annotations

import os
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torch.utils.data import Dataset

from .architecture import CLASS_NAMES


IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".tif", ".tiff")
LABEL_DIRECTORY = {"standing_water": "water"}


def default_dataset_root() -> Path:
    configured = os.getenv("AGRIVISION_DATA_ROOT")
    if configured:
        return Path(configured)
    repository_root = Path(__file__).resolve().parents[4]
    repository_dataset = repository_root / "backend" / "data" / "agriculture_vision"
    discovered_dataset = Path(r"C:\AgricultureVision2021")
    return discovered_dataset if discovered_dataset.exists() else repository_dataset


def find_file(directory: Path, stem: str) -> Path | None:
    for extension in IMAGE_EXTENSIONS:
        candidate = directory / f"{stem}{extension}"
        if candidate.is_file():
            return candidate
    return None


def label_directory(split_root: Path, class_name: str) -> Path:
    return split_root / "labels" / LABEL_DIRECTORY.get(class_name, class_name)


def validate_dataset(root: Path, require_test_labels: bool = False, require_test_split: bool = False) -> list[str]:
    errors: list[str] = []
    splits = ("train", "val", "test") if require_test_split else ("train", "val")
    for split in splits:
        split_root = root / split
        if not split_root.is_dir():
            errors.append(f"missing split directory: {split_root}")
            continue
        rgb_dir = split_root / "images" / "rgb"
        nir_dir = split_root / "images" / "nir"
        boundary_dir = split_root / "boundaries"
        valid_mask_dir = split_root / "masks"
        for directory in (rgb_dir, nir_dir, boundary_dir, valid_mask_dir):
            if not directory.is_dir():
                errors.append(f"missing directory: {directory}")
        for class_name in CLASS_NAMES:
            label_dir = label_directory(split_root, class_name)
            if split != "test" or require_test_labels:
                if not label_dir.is_dir():
                    errors.append(f"missing directory: {label_dir}")
        if not rgb_dir.is_dir():
            continue
        rgb_files = [path for path in rgb_dir.iterdir() if path.suffix.lower() in IMAGE_EXTENSIONS]
        if not rgb_files:
            errors.append(f"no RGB images found in: {rgb_dir}")
        for rgb_file in rgb_files:
            stem = rgb_file.stem
            required = [
                ("NIR", find_file(nir_dir, stem)),
                ("boundary", find_file(boundary_dir, stem)),
                ("valid mask", find_file(valid_mask_dir, stem)),
            ]
            if split != "test" or require_test_labels:
                required.extend((name, find_file(label_directory(split_root, name), stem)) for name in CLASS_NAMES)
            for name, path in required:
                if path is None:
                    errors.append(f"{split}/{stem}: missing {name} pair")
    return errors


def load_channel(path: Path, size: tuple[int, int], mode: str = "RGB") -> np.ndarray:
    image = Image.open(path).convert(mode).resize(size, Image.Resampling.BILINEAR if mode == "RGB" else Image.Resampling.NEAREST)
    return np.asarray(image, dtype=np.float32) / 255.0


class AgricultureVisionDataset(Dataset):
    def __init__(self, root: Path, split: str, image_size: int = 512, augment: bool = False):
        self.root = root / split
        self.image_size = image_size
        self.augment = augment
        self.samples = []
        rgb_dir = self.root / "images" / "rgb"
        for rgb_path in sorted(rgb_dir.iterdir()):
            if rgb_path.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            stem = rgb_path.stem
            nir_path = find_file(self.root / "images" / "nir", stem)
            boundary_path = find_file(self.root / "boundaries", stem)
            valid_path = find_file(self.root / "masks", stem)
            labels = [find_file(label_directory(self.root, name), stem) for name in CLASS_NAMES]
            if nir_path and boundary_path and valid_path and all(labels):
                self.samples.append((rgb_path, nir_path, boundary_path, valid_path, labels))
        if not self.samples:
            raise ValueError(f"No complete {split} samples found under {self.root}")

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, index: int):
        rgb_path, nir_path, boundary_path, valid_path, label_paths = self.samples[index]
        size = (self.image_size, self.image_size)
        rgb = load_channel(rgb_path, size, "RGB")
        nir = load_channel(nir_path, size, "L")
        labels = np.stack([load_channel(path, size, "L") > 0.5 for path in label_paths], axis=0).astype(np.float32)
        boundary = load_channel(boundary_path, size, "L") > 0.5
        valid = load_channel(valid_path, size, "L") > 0.5
        image = np.concatenate((rgb, nir[None, ...]), axis=0)
        if self.augment and np.random.rand() < 0.5:
            image = image[:, :, ::-1].copy()
            labels = labels[:, :, ::-1].copy()
            boundary = boundary[:, ::-1].copy()
            valid = valid[:, ::-1].copy()
        return {
            "image": torch.from_numpy(image),
            "labels": torch.from_numpy(labels),
            "valid": torch.from_numpy(valid.astype(np.float32)),
            "boundary": torch.from_numpy(boundary.astype(np.float32)),
            "name": rgb_path.name,
        }