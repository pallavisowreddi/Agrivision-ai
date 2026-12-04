# Agriculture-Vision Dataset Setup Instructions

## Dataset Overview
The **Agriculture-Vision** dataset (SHI-Labs, 2019) contains 21,061 aerial farmland images captured across the US with RGB and Near-Infrared (NIR) channels.

It contains pixel-level annotations for 6 farmland anomaly classes:
1. **Cloud Shadow**
2. **Double Plant**
3. **Planter Skip**
4. **Standing Water**
5. **Waterway**
6. **Weed Cluster**

> **Academic Honesty Notice:** Agriculture-Vision is an aerial farmland pattern/anomaly segmentation dataset. It is NOT a plant disease dataset. Plant leaf disease diagnostics are handled by a separate crop pathology classifier (PlantVillage corpus).

## Directory Structure
```
backend/data/
├── raw/         # Original Agriculture-Vision dataset tar.gz archives (Git ignored)
├── processed/   # Preprocessed HDF5 / TFRecord tiles (Git ignored)
└── samples/     # Sample aerial evaluation tiles for demo testing
```

## Downloading the Dataset
1. Visit the official repository: https://github.com/SHI-Labs/Agriculture-Vision
2. Request access via the official challenge release terms.
3. Extract `supervised/` images and masks into `backend/data/raw/`.
4. Run preprocessing script: `python -m app.ml.preprocessing.prepare_dataset`

## Local Dataset Discovery
The current machine contains Agriculture-Vision imagery at `C:\AgricultureVision2021`.
The application and segmentation tools discover that location automatically unless
`AGRIVISION_DATA_ROOT` is set. It currently contains only `test_rgb` imagery, so it
does not satisfy the supervised `train`, `val`, and labeled `test` layout required
for training or evaluation. Do not create placeholder labels or weights; add the
official supervised release and rerun `prepare_dataset --validate-only` first.
