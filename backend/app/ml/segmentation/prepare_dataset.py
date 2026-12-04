from __future__ import annotations

import argparse
import shutil
import tarfile
import zipfile
from pathlib import Path

from .dataset import default_dataset_root, validate_dataset


def extract_archive(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    if archive.suffix.lower() == ".zip":
        with zipfile.ZipFile(archive) as handle:
            handle.extractall(destination)
    elif archive.name.lower().endswith((".tar.gz", ".tgz", ".tar")):
        with tarfile.open(archive) as handle:
            handle.extractall(destination, filter="data")
    else:
        raise ValueError("Supported archives are .zip, .tar, .tar.gz, and .tgz.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepare and validate an official Agriculture-Vision dataset.")
    parser.add_argument("--data-root", type=Path, default=default_dataset_root())
    parser.add_argument("--archive", type=Path, help="Official dataset archive obtained under the Agriculture-Vision terms.")
    parser.add_argument("--validate-only", action="store_true")
    args = parser.parse_args()
    if args.archive:
        if not args.archive.is_file():
            parser.error(f"archive not found: {args.archive}")
        if args.data_root.exists() and any(args.data_root.iterdir()):
            parser.error(f"refusing to extract into non-empty directory: {args.data_root}")
        extract_archive(args.archive, args.data_root)
    elif not args.validate_only:
        parser.error("provide --archive from the official dataset release, or use --validate-only")
    errors = validate_dataset(args.data_root)
    if errors:
        print("Dataset validation failed:")
        print("\n".join(f"- {error}" for error in errors))
        return 1
    print(f"Dataset validation passed: {args.data_root}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())