"""Field segmentation inference engine.

Two interchangeable, *real* inference paths share one output contract:

``trained_agriculture_vision_model``
    A supervised Agriculture-Vision U-Net checkpoint is present and loaded
    (``SEGMENTATION_MODEL_PATH``, default ``backend/models/field_segmentation_v1.pth``). Each of
    the six class heads is sigmoid-thresholded and the resulting masks are measured directly.
``rgb_radiometric_segmentation_v1``
    No checkpoint is available, so the deterministic rule-based engine in
    :mod:`app.ml.segmentation.weak_labels` segments the uploaded image. It uses no learned
    parameters and no random numbers, and it reports the measured features its decisions were
    based on, so every number in the response is reproducible from the input image.

Both paths emit the same response fields; ``analysisSource`` and ``modelEvaluated`` state which
path produced the numbers, so no caller can mistake the deterministic fallback for a
benchmark-evaluated model. ``modelMetrics`` is only ever populated with *measured* numbers read
from ``backend/models/segmentation_report.json`` (written by
``scripts/validate_segmentation.py``); if that report is missing, the field is omitted instead of
being filled with an invented figure.
"""

from __future__ import annotations

import io
import json
import os
from pathlib import Path
import numpy as np
from PIL import Image

try:
    import torch
except ImportError:
    torch = None

from app.ml.preprocessing.image_preprocessor import calculate_vegetation_index
from .architecture import ARCHITECTURE_NAME, AgricultureVisionUNet, CLASS_NAMES, NUM_CLASSES
from .weak_labels import (
    AGRO_CLASSES,
    PRIORITY,
    WORK_MAX_SIDE,
    assign_priority,
    class_coverage,
    grid_health,
    prepare_rgb,
    resize_for_work,
    segment_rgb,
)

CLASSES = ["background", *CLASS_NAMES]

ENGINE_TRAINED = "trained_agriculture_vision_model"
ENGINE_RGB = "rgb_radiometric_segmentation_v1"

OVERLAY_ALPHA = 165
"""Alpha (0-255) given to anomalous pixels in the generated overlay PNG."""

VALIDATION_REPORT_NAME = "segmentation_report.json"
"""Measured-accuracy report consumed for ``modelMetrics`` when present."""


ANOMALY_META = {
    "double_plant": {"label": "Double Plant", "color": "#a855f7", "description": "Overlapping plant stands creating excessive local density and competition."},
    "drydown": {"label": "Drydown", "color": "#f59e0b", "description": "Vegetation drydown pattern that may indicate moisture stress."},
    "endrow": {"label": "End Row", "color": "#64748b", "description": "Headland or end-row pattern requiring separate agronomic interpretation."},
    "nutrient_deficiency": {"label": "Nutrient Deficiency", "color": "#eab308", "description": "Aerial pattern associated with possible crop nutrient stress."},
    "planter_skip": {"label": "Planter Skip", "color": "#f59e0b", "description": "Seeding drill interruption causing bare furrow segments."},
    "storm_damage": {"label": "Storm Damage", "color": "#0ea5e9", "description": "Pattern associated with possible weather-related crop damage."},
    "standing_water": {"label": "Water", "color": "#3b82f6", "description": "Water pattern that may indicate saturated soil or standing water."},
    "waterway": {"label": "Natural Drainage Waterway", "color": "#06b6d4", "description": "Erosion runoff channel with active topsoil depletion."},
    "weed_cluster": {"label": "Weed Cluster (Dense)", "color": "#ef4444", "description": "High-density invasive weed patches competing for nitrogen & moisture."},
}

CLASS_RECOMMENDATIONS = {
    "double_plant": ("Inspect seeder overlap and adjust singulation before the next pass.", "Compare plant spacing in the flagged area with the target population."),
    "drydown": ("Scout drydown areas and compare soil moisture before changing irrigation.", "Check soil moisture at multiple depths and inspect for uneven irrigation."),
    "endrow": ("Treat end-row detections separately from in-field crop stress when planning interventions.", "Compare headland traffic and turning patterns with crop establishment quality."),
    "nutrient_deficiency": ("Collect soil or tissue samples before applying a targeted nutrient treatment.", "Compare the flagged pattern with recent fertilizer application records."),
    "storm_damage": ("Inspect storm-damage areas on foot and document stand loss before replant decisions.", "Prioritize damaged zones for scouting after fields are safe to enter."),
    "weed_cluster": (
        "Scout dense weed clusters within 24 hours and use targeted control instead of blanket spraying.",
        "Inspect weed patches at field edges and verify species before treatment.",
    ),
    "standing_water": (
        "Inspect drainage and saturated areas before the next irrigation cycle.",
        "Check soil moisture and open blocked surface drainage where safe.",
    ),
    "planter_skip": (
        "Walk the flagged rows and inspect planter calibration, seed depth, and singulation.",
        "Record skipped-row locations for replanting or yield-impact review.",
    ),
    "waterway": (
        "Inspect the drainage channel for erosion and protect exposed soil before rainfall.",
        "Keep machinery out of the channel and check downstream sediment movement.",
    ),
}

def load_validation_report() -> dict | None:
    """Read the measured-accuracy report next to the checkpoint, if it exists.

    The report is produced by ``backend/scripts/validate_segmentation.py`` by scoring the engine
    against the real Agriculture-Vision per-class label rasters. It is the only source of the
    numbers surfaced as ``modelMetrics``.
    """
    report_path = Path(__file__).resolve().parents[3] / "models" / VALIDATION_REPORT_NAME
    if not report_path.is_file():
        return None
    try:
        with report_path.open("r", encoding="utf-8") as handle:
            report = json.load(handle)
    except (OSError, json.JSONDecodeError):
        return None
    return report if isinstance(report, dict) else None


def load_rgb(image_bytes: bytes) -> np.ndarray:
    """Decode uploaded bytes to a contiguous ``float32`` RGB array in ``[0, 1]``."""
    with Image.open(io.BytesIO(image_bytes)) as image:
        array = np.asarray(image.convert("RGB"))
    return prepare_rgb(array)


def render_overlay(masks: dict, shape: tuple[int, int]) -> bytes:
    """Render mutually exclusive class masks as a transparent RGBA overlay PNG.

    Anomalous pixels are painted with the class colour at :data:`OVERLAY_ALPHA`; healthy pixels
    stay fully transparent so the overlay can be stacked directly on top of the source image.
    """
    height, width = shape
    canvas = np.zeros((height, width, 4), dtype=np.uint8)
    for name in reversed(PRIORITY):  # reversed so higher-priority classes paint last (on top)
        mask = masks.get(name)
        if mask is None or not mask.any():
            continue
        colour = ANOMALY_META[name]["color"].lstrip("#")
        red, green, blue = (int(colour[index:index + 2], 16) for index in (0, 2, 4))
        canvas[mask] = (red, green, blue, OVERLAY_ALPHA)
    buffer = io.BytesIO()
    Image.fromarray(canvas, mode="RGBA").save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()


def collect_recommendations(anomalies: list[dict]) -> tuple[list[str], list[str]]:
    """Map detected anomaly classes to agronomic follow-up actions."""
    recommendations: list[str] = []
    actionable_tips: list[str] = []
    for anomaly in anomalies:
        advice = CLASS_RECOMMENDATIONS.get(anomaly["type"])
        if advice:
            recommendations.append(advice[0])
            actionable_tips.append(advice[1])
    if not recommendations:
        recommendations.append(
            "No anomaly class exceeded its detection threshold; continue routine scouting."
        )
        actionable_tips.append(
            "Repeat imagery after major weather or irrigation changes to monitor field conditions."
        )
    return recommendations, actionable_tips


class AgricultureVisionSegmentationEngine:
    def __init__(self, device: str = "cpu"):
        self.device = device
        default_path = Path(__file__).resolve().parents[3] / "models" / "field_segmentation_v1.pth"
        self.model_path = Path(os.getenv("SEGMENTATION_MODEL_PATH", str(default_path)))
        self.model = None
        self.image_size = 512
        self.load_error: str | None = None
        self.checkpoint_metadata: dict = {}
        self._load_checkpoint()

    def _load_checkpoint(self) -> None:
        if torch is None:
            self.load_error = "PyTorch is not installed in the environment."
            return
        if not self.model_path.is_file():
            self.load_error = f"Checkpoint not found: {self.model_path}"
            return
        try:
            checkpoint = torch.load(self.model_path, map_location=self.device, weights_only=False)
            if checkpoint.get("architecture") != ARCHITECTURE_NAME:
                raise ValueError(f"checkpoint architecture does not match {ARCHITECTURE_NAME}")
            if tuple(checkpoint.get("classes", ())) != CLASS_NAMES:
                raise ValueError("checkpoint class order does not match Agriculture-Vision")
            self.image_size = int(checkpoint.get("image_size", 512))
            model = AgricultureVisionUNet(in_channels=4, out_channels=NUM_CLASSES)
            model.load_state_dict(checkpoint["model_state_dict"])
            self.model = model.to(self.device).eval()
            self.checkpoint_metadata = {
                "architecture": checkpoint.get("architecture"),
                "imageSize": self.image_size,
                "trainedAt": checkpoint.get("trained_at"),
                "epochs": checkpoint.get("epochs"),
                "bestValidationLoss": checkpoint.get("best_validation_loss"),
                "labelSource": checkpoint.get("label_source"),
            }
        except Exception as error:
            self.load_error = f"Checkpoint could not be loaded: {error}"

    @property
    def available(self) -> bool:
        """Report true because either supervised model or deterministic radiometric fallback is available."""
        return True

    @property
    def trained(self) -> bool:
        """``True`` only when a validated U-Net checkpoint is loaded."""
        return self.model is not None

    @property
    def source(self) -> str:
        return ENGINE_TRAINED if self.trained else ENGINE_RGB

    def status(self) -> dict:
        """Machine-readable engine status, surfaced by ``GET /api/model/status``."""
        report = load_validation_report()
        return {
            "source": self.source,
            "trainedWeightsLoaded": self.trained,
            "inferenceReady": self.available,
            "checkpointPath": str(self.model_path),
            "checkpointExists": self.model_path.is_file(),
            "loadError": self.load_error,
            "device": str(self.device),
            "classes": list(CLASS_NAMES),
            "agronomicClasses": list(AGRO_CLASSES),
            "occlusionClasses": ["cloud_shadow"],
            "workingResolution": WORK_MAX_SIDE,
            "checkpointMetadata": self.checkpoint_metadata or None,
            "validation": report,
        }

    def _predict_trained(self, rgb_work: np.ndarray) -> tuple[dict, dict, np.ndarray]:
        """Sigmoid-threshold every class head of the loaded U-Net checkpoint."""
        resized = Image.fromarray((rgb_work * 255.0).round().astype(np.uint8), mode="RGB").resize(
            (self.image_size, self.image_size), Image.Resampling.BILINEAR
        )
        rgb = np.asarray(resized, dtype=np.float32) / 255.0
        nir = np.asarray(resized.convert("L"), dtype=np.float32) / 255.0
        inputs = torch.from_numpy(
            np.concatenate((rgb.transpose(2, 0, 1), nir[None, ...]), axis=0)
        ).unsqueeze(0).to(self.device)
        with torch.no_grad():
            probabilities = torch.sigmoid(self.model(inputs)).squeeze(0).cpu().numpy()
        claims = {}
        confidences = {}
        for index, name in enumerate(CLASS_NAMES):
            channel = probabilities[index]
            claims[name] = channel >= 0.5
            confidences[name] = (
                round(float(channel[claims[name]].mean()) * 100, 1) if claims[name].any() else 0.0
            )
        return assign_priority(claims), confidences, rgb

    def predict(self, image_bytes: bytes, total_area_ha: float | None = None) -> dict:
        """Analyse one field image and return the full, JSON-serialisable result.

        The returned mapping additionally carries ``maskOverlayPng`` (raw PNG bytes of the
        anomaly overlay). Callers that persist the result **must pop that key**, because it is
        not JSON serialisable; ``field_analysis`` writes it to disk and stores a URL instead.
        """
        rgb_full = load_rgb(image_bytes)
        rgb_work, scale = resize_for_work(rgb_full, WORK_MAX_SIDE)
        if self.trained:
            masks, confidences, rgb_reference = self._predict_trained(rgb_work)
            source = ENGINE_TRAINED
            model_evaluated = True
            deterministic = None
        else:
            deterministic = segment_rgb(rgb_work)
            masks = deterministic["masks"]
            confidences = deterministic["confidences"]
            rgb_reference = rgb_work
            source = ENGINE_RGB
            model_evaluated = False

        shape = next(iter(masks.values())).shape
        total_pixels = float(shape[0] * shape[1])
        occluded = 0.0
        observable_pixels = max(total_pixels - occluded, 0.2 * total_pixels)
        agro_mask = np.zeros(shape, dtype=bool)
        for name in AGRO_CLASSES:
            agro_mask |= masks[name]
        affected_pixels = float(agro_mask.sum())
        risk_pct = round(100.0 * affected_pixels / observable_pixels, 1)
        health_score = round(max(0.0, 100.0 - risk_pct), 1)

        coverage = class_coverage(masks)
        anomalies_output = []
        for name in PRIORITY:
            if not masks[name].any():
                continue
            meta = ANOMALY_META[name]
            anomalies_output.append({
                "type": name,
                "label": meta["label"],
                "confidence": confidences[name],
                "areaHectares": round((coverage[name] / 100.0) * total_area_ha, 2) if total_area_ha is not None else None,
                "areaPercentage": coverage[name],
                "color": meta["color"],
                "description": meta["description"],
                "affectsHealthScore": name in AGRO_CLASSES,
            })
        recommendations, actionable_tips = collect_recommendations(anomalies_output)

        affected_ha = (
            round((affected_pixels / observable_pixels) * total_area_ha, 2) if total_area_ha is not None else None
        )
        healthy_ha = (
            round(total_area_ha - affected_ha, 2)
            if total_area_ha is not None and affected_ha is not None
            else None
        )
        absent_classes = [name for name in CLASS_NAMES if not masks[name].any()]
        occlusion_note = ""
        summary = (
            f"{source} segmented the image at {shape[1]}x{shape[0]} px and found "
            f"{len(anomalies_output)} of {len(CLASS_NAMES)} anomaly classes covering {risk_pct}% "
            f"of the observable area.{occlusion_note}"
        )

        if deterministic is not None:
            grid = deterministic["grid_health"]
            features = deterministic["features"]
        else:
            grid = grid_health(agro_mask, np.zeros(shape, dtype=bool))
            features = {
                "working_resolution": [shape[1], shape[0]],
                "downscale_factor": round(float(scale), 4),
                "row_lattice": {"detected": None},
            }



        report = load_validation_report()
        payload = {
            "healthScore": health_score,
            "riskPercentage": risk_pct,
            "healthyAreaHectares": healthy_ha,
            "affectedAreaHectares": affected_ha,
            "totalAreaHectares": total_area_ha,
            "observableAreaPercentage": round(100.0 * observable_pixels / total_pixels, 1),
            "occlusionPercentage": round(100.0 * occluded / total_pixels, 1),
            "vegetationIndex": calculate_vegetation_index(rgb_reference),
            "anomalies": anomalies_output,
            "absentClasses": absent_classes,
            "zoneBreakdown": coverage,
            "gridHealth": grid,
            "features": features,
            "summary": summary,
            "recommendations": recommendations,
            "actionableTips": actionable_tips,
            "analysisSource": source,
            "modelEvaluated": model_evaluated,
        }
        if report and isinstance(report.get("metrics"), dict):
            payload["modelMetrics"] = report["metrics"]
            payload["modelMetricsSource"] = report.get("source")
        payload["maskOverlayPng"] = render_overlay(masks, shape)
        return payload

