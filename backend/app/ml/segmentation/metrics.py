import numpy as np

def compute_segmentation_metrics(predictions: np.ndarray, targets: np.ndarray, valid: np.ndarray | None = None):
    if predictions.shape != targets.shape:
        raise ValueError("predictions and targets must have the same shape")
    if valid is None:
        valid = np.ones(predictions.shape[0:1] + predictions.shape[2:], dtype=bool)
    valid = valid.astype(bool)[:, None, :, :]
    predictions = predictions.astype(bool) & valid
    targets = targets.astype(bool) & valid
    intersection = np.logical_and(predictions, targets).sum(axis=(0, 2, 3))
    union = np.logical_or(predictions, targets).sum(axis=(0, 2, 3))
    pred_count = predictions.sum(axis=(0, 2, 3))
    target_count = targets.sum(axis=(0, 2, 3))
    iou = (intersection + 1e-7) / (union + 1e-7)
    dice = (2 * intersection + 1e-7) / (pred_count + target_count + 1e-7)
    precision = (intersection + 1e-7) / (pred_count + 1e-7)
    recall = (intersection + 1e-7) / (target_count + 1e-7)
    return {"mIoU": float(iou.mean()), "dice": float(dice.mean()), "precision": float(precision.mean()), "recall": float(recall.mean())}
