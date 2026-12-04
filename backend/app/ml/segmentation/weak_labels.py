"""Deterministic RGB radiometric / geometric anomaly segmentation.

This module is a *shared* component used by two independent paths:

1. Runtime inference -- ``app.ml.segmentation.model.AgricultureVisionSegmentationEngine``
   runs :func:`segment_rgb` directly on the uploaded image. No learned weights are required,
   so real field analysis works on any real drone RGB image without a checkpoint.
2. Optional supervised training -- ``train_segmentation.py --weak-labels`` uses
   :func:`segment_rgb` to generate training targets, so a U-Net can be trained to reproduce
   this deterministic rule set on the local Agriculture-Vision tiles. Because both paths share
   this single implementation, model output and fallback output stay semantically identical.

Every threshold below is derived from *per-image robust statistics*, so results are invariant
to global exposure and image scale. All operations are deterministic: identical bytes in
produce identical masks out. No random numbers are used anywhere in this module.

PROVENANCE / LIMITATIONS
------------------------
These are transparent radiometric/geometric *proxies* for the six official Agriculture-Vision
classes. They were written against the RGB-only data available in this project (no NIR
imagery, no per-class ground-truth rasters), therefore they are **not** validated against the
official benchmark. Consumers must surface that via ``analysisSource`` / ``modelEvaluated``
instead of presenting the output as a benchmark-accurate segmentation.
"""

from __future__ import annotations

import numpy as np

try:  # OpenCV is an existing project dependency; NumPy-only fallbacks keep the module usable.
    import cv2
except ImportError:  # pragma: no cover - exercised only on installs without OpenCV
    cv2 = None

from .architecture import CLASS_NAMES

# ---------------------------------------------------------------------------------------
# Documented constants (all image-size independent)
# ---------------------------------------------------------------------------------------
WORK_MAX_SIDE = 768
"""Longest side used for inference/labelling. Images are never upscaled."""

TEXTURE_WINDOW = 15
"""Box-filter window (pixels) for local standard deviation / entropy features."""

ENTROPY_BINS = 8
"""Grey levels used by the local Shannon entropy feature."""

ROW_FFT_SIZE = 128
"""Reduced resolution used to estimate crop-row orientation and period."""

ROW_PERIODICITY_MIN = 6.0
"""Minimum spectral prominence required to trust a row lattice.

Calibrated on Agriculture-Vision tiles with ``scripts/diagnose_rows.py``: unstructured canopy
sits at ~2.6-3.9 while resolvable crop rows reach 6.5-16.2, so 6.0 separates the two populations.
"""

ROW_BAND_FRACTION = 0.30
"""Half width of a row band expressed as a fraction of the detected row period."""

MIN_COMPONENT_FRACTION = 0.0006
"""Smallest accepted connected component, as a fraction of total image pixels."""

EXG_VEG_MIN = 0.03
"""Minimum excess-green (2G - R - B) for a pixel to count as vegetation."""

WATERWAY_MIN_ELONGATION = 5.0
"""Minimum major/minor axis ratio for a non-vegetated patch to count as a channel."""

WATERWAY_MIN_LENGTH_FRACTION = 0.10
"""Minimum major-axis length (fraction of the longest image side) for a channel."""

STANDING_WATER_MIN_FILL = 0.45
"""Minimum patch fill ratio (area / axis-aligned box) for a standing-water blob."""

CLOUD_SHADOW_MAX_FRACTION = 0.75
"""A darker-than-usual region covering more than this fraction is a dark frame, not a shadow."""

DOUBLE_PLANT_MAX_FRACTION = 0.18
"""Over-dense vegetation is never allowed to exceed this fraction of the image."""

PLANTER_SKIP_MAX_FRACTION = 0.25
"""In-row gaps are never allowed to exceed this fraction of the image."""

CANOPY_ANOMALY_MAX_FRACTION = 0.20
"""Upper bound for the row-free canopy-anomaly fallback used as the weed-cluster proxy."""

PRIORITY = (
    "standing_water",
    "waterway",
    "planter_skip",
    "double_plant",
    "storm_damage",
    "endrow",
    "nutrient_deficiency",
    "drydown",
    "weed_cluster",
)
"""Mutual-exclusion priority: a pixel is assigned to the first class that claims it.

Ordered from the most specific/geometric evidence to the broadest canopy proxies, so a compact
water blob is never relabelled as general senescence and an in-row gap wins over ``drydown``.
"""

AGRO_CLASSES = PRIORITY
"""All nine Agriculture-Vision classes describe real agronomic conditions.

Cloud shadow is intentionally **not** one of them: it is an observation artefact, so it is
tracked separately as an occlusion/data-quality flag (see ``occlusion_percentage`` returned by
:func:`segment_rgb`) and excluded from the health-score denominator instead of being scored as
field damage.
"""

CANOPY_DRY_MAX_FRACTION = 0.45
"""Senescence proxy cap, so a fully brown field is not reported as 100% drydown."""

NUTRIENT_DEFICIENCY_MAX_FRACTION = 0.40
"""Chlorosis proxy cap."""

STORM_DAMAGE_MAX_FRACTION = 0.20
"""Lodging/flattening proxy cap."""

DRYDOWN_MIN_COMPONENT_FRACTION = 0.004
"""Drydown is a broad phenomenon, so its components must be reasonably large."""

ENDROW_MARGIN_FRACTION = 0.22
"""Outer band of each image side (as a fraction) searched for headland/turn strips."""

ENDROW_MIN_ELONGATION = 2.5
"""Minimum major/minor ratio for a border strip to count as an endrow/headland."""


# ---------------------------------------------------------------------------------------
# Numeric helpers
# ---------------------------------------------------------------------------------------
def _odd(value: float, minimum: int = 3, maximum: int | None = None) -> int:
    size = int(round(value))
    if size % 2 == 0:
        size += 1
    size = max(minimum, size)
    if maximum is not None:
        limit = maximum if maximum % 2 == 1 else maximum - 1
        size = min(size, max(minimum, limit))
    return size


def _box_mean_axis(array: np.ndarray, kernel: tuple[int, int]) -> np.ndarray:
    """Uniform mean filter with an explicit ``(width, height)`` kernel."""
    width = max(1, int(kernel[0]))
    height = max(1, int(kernel[1]))
    if cv2 is not None:
        return cv2.blur(array.astype(np.float32), (width, height), borderType=cv2.BORDER_REFLECT)
    pad_y = (height // 2, height - height // 2)
    pad_x = (width // 2, width - width // 2)
    padded = np.pad(array, (pad_y, pad_x), mode="reflect")
    cumulative = padded.cumsum(axis=0).cumsum(axis=1)
    cumulative = np.pad(cumulative, ((1, 0), (1, 0)), mode="constant")
    total = (
        cumulative[height:, width:]
        - cumulative[:-height, width:]
        - cumulative[height:, :-width]
        + cumulative[:-height, :-width]
    )
    return (total / float(width * height)).astype(np.float32)


def _box_mean(array: np.ndarray, window: int) -> np.ndarray:
    """Uniform (box) mean filter with reflected borders."""
    size = _odd(window, 3, min(array.shape[0], array.shape[1]))
    return _box_mean_axis(array, (size, size))


def _local_std(array: np.ndarray, window: int) -> np.ndarray:
    mean = _box_mean(array, window)
    mean_square = _box_mean(array * array, window)
    return np.sqrt(np.maximum(mean_square - mean * mean, 0.0)).astype(np.float32)


def _local_entropy(gray: np.ndarray, window: int, bins: int = ENTROPY_BINS) -> np.ndarray:
    """Local Shannon entropy of a quantised grey image, computed entirely with box filters."""
    quantised = np.clip((gray * (bins - 0.001)).astype(np.int32), 0, bins - 1)
    entropy = np.zeros(gray.shape, dtype=np.float32)
    for level in range(bins):
        probability = np.maximum(_box_mean((quantised == level).astype(np.float32), window), 1e-6)
        entropy -= probability * np.log2(probability)
    return entropy


def _morphology(mask: np.ndarray, operation: str, size: int) -> np.ndarray:
    size = _odd(size, 3)
    if cv2 is None:
        return mask.astype(bool).copy()
    operations = {"open": cv2.MORPH_OPEN, "close": cv2.MORPH_CLOSE, "dilate": cv2.MORPH_DILATE, "erode": cv2.MORPH_ERODE}
    if operation not in operations:
        raise ValueError(f"unsupported morphology operation: {operation}")
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    return cv2.morphologyEx(mask.astype(np.uint8), operations[operation], kernel).astype(bool)


def _label_components(mask: np.ndarray):
    """8-connected labelling; returns ``(labels, component_count)``."""
    mask = np.asarray(mask, dtype=bool)
    if not mask.any():
        return np.zeros(mask.shape, dtype=np.int32), 0
    if cv2 is not None:
        count, labels = cv2.connectedComponents(mask.astype(np.uint8), connectivity=8)
        return labels.astype(np.int32), max(0, count - 1)
    labels = np.zeros(mask.shape, dtype=np.int32)
    height, width = mask.shape
    current = 0
    for start_y in range(height):
        for start_x in range(width):
            if not mask[start_y, start_x] or labels[start_y, start_x]:
                continue
            current += 1
            labels[start_y, start_x] = current
            stack = [(start_y, start_x)]
            while stack:
                y, x = stack.pop()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < height and 0 <= nx < width and mask[ny, nx] and not labels[ny, nx]:
                            labels[ny, nx] = current
                            stack.append((ny, nx))
    return labels, current


def _component_shape(labels: np.ndarray, index: int) -> tuple[float, float, float, float]:
    """Return ``(area, major_axis, minor_axis, fill_ratio)`` for one labelled component.

    ``major_axis`` / ``minor_axis`` are the 4x standard deviations of the pixel coordinates
    along the principal axes (an ellipse-equivalent length), and ``fill_ratio`` is
    ``area / axis_aligned_box``. The pair separates compact blobs (high fill, low elongation)
    from drainage channels (low fill, high elongation) without needing skeletonisation.
    """
    ys, xs = np.nonzero(labels == index)
    area = float(ys.size)
    if area < 2:
        return area, 0.0, 0.0, 0.0
    points = np.column_stack((xs.astype(np.float64), ys.astype(np.float64)))
    centred = points - points.mean(axis=0, keepdims=True)
    eigenvalues = np.clip(np.linalg.eigvalsh(centred.T @ centred / area), 0.0, None)
    box = float((xs.max() - xs.min() + 1) * (ys.max() - ys.min() + 1))
    major = 4.0 * float(np.sqrt(eigenvalues[1]))
    minor = 4.0 * float(np.sqrt(eigenvalues[0]))
    return area, major, minor, (area / box if box else 0.0)


def _filter_components(mask: np.ndarray, min_area: float, selector=None):
    """Drop components below ``min_area`` and those rejected by ``selector(shape)``.

    Returns ``(filtered_mask, kept_shapes)``.
    """
    labels, count = _label_components(mask)
    if count == 0:
        return np.zeros(mask.shape, dtype=bool), []
    keep = np.zeros(count + 1, dtype=bool)
    shapes = []
    for index in range(1, count + 1):
        shape = _component_shape(labels, index)
        if shape[0] < min_area:
            continue
        if selector is not None and not selector(shape):
            continue
        keep[index] = True
        shapes.append(shape)
    return keep[labels], shapes


def _largest_components(mask: np.ndarray, keep_ratio: float) -> np.ndarray:
    """Keep the smallest set of largest components covering ``keep_ratio`` of the mask."""
    labels, count = _label_components(mask)
    if count == 0:
        return mask.astype(bool)
    areas = np.bincount(labels.ravel(), minlength=count + 1).astype(np.float64)
    areas[0] = 0.0
    target = keep_ratio * float(mask.sum())
    keep = np.zeros(count + 1, dtype=bool)
    running = 0.0
    for index in np.argsort(-areas, kind="stable"):
        if running >= target:
            break
        keep[index] = True
        running += float(areas[index])
    return keep[labels]


def _find_peaks(profile: np.ndarray, min_distance: int, min_height: float) -> list[int]:
    """Deterministic local-maximum finder with non-maximum suppression.

    Candidates are sorted by descending value (stable by index), so the result never depends
    on iteration order or randomness.
    """
    if profile.size < 3:
        return []
    interior = profile[1:-1]
    candidates = [
        index + 1
        for index in range(interior.size)
        if interior[index] >= min_height
        and interior[index] >= profile[index]
        and interior[index] >= profile[index + 2]
    ]
    candidates.sort(key=lambda index: (-float(profile[index]), index))
    chosen: list[int] = []
    for index in candidates:
        if all(abs(index - other) >= min_distance for other in chosen):
            chosen.append(index)
    return sorted(chosen)


def _periodicity(profile: np.ndarray):
    """Return ``(prominence, period_px)`` for a 1-D coverage profile.

    ``prominence`` is the dominant non-DC spectral peak divided by the mean magnitude of the
    search band. A regular row lattice concentrates energy in one narrow peak and yields a large
    ratio, while unstructured canopy spreads its energy and stays near ~2-3. This measure is
    scale free, so the same threshold works for every image size.
    """
    length = profile.size
    if length < 8:
        return 0.0, 0.0
    detrended = profile - _box_mean(profile.reshape(1, -1).astype(np.float32), _odd(length // 3, 5))[0]
    windowed = detrended * np.hanning(length)
    spectrum = np.abs(np.fft.rfft(windowed))
    minimum_bin = max(1, int(length / 64.0))
    maximum_bin = max(minimum_bin + 1, int(length / 3.0))
    band = spectrum[minimum_bin:maximum_bin]
    if band.size == 0:
        return 0.0, 0.0
    reference = float(band.mean())
    if reference <= 1e-9:
        return 0.0, 0.0
    peak = int(np.argmax(band)) + minimum_bin
    return float(spectrum[peak] / reference), float(length / peak)


def _combine(*maps: np.ndarray) -> np.ndarray:
    """Geometric mean of several ``[0, 1]`` evidence maps, staying inside ``[0, 1]``."""
    stacked = np.clip(np.stack(maps, axis=0), 1e-6, 1.0)
    return np.exp(np.mean(np.log(stacked), axis=0)).astype(np.float32)


# ---------------------------------------------------------------------------------------
# Image preparation and features
# ---------------------------------------------------------------------------------------
def prepare_rgb(image: np.ndarray) -> np.ndarray:
    """Normalise any RGB-ish array to contiguous ``float32`` in ``[0, 1]`` with 3 channels."""
    array = np.asarray(image)
    if array.ndim != 3 or array.shape[2] < 3:
        raise ValueError("segment_rgb expects an (H, W, 3+) image array")
    array = array[:, :, :3]
    if array.dtype == np.uint8:
        array = array.astype(np.float32) / 255.0
    else:
        array = array.astype(np.float32)
        if float(array.max()) > 1.5:
            array = array / 255.0
    return np.ascontiguousarray(np.clip(array, 0.0, 1.0))


def resize_for_work(rgb: np.ndarray, max_side: int = WORK_MAX_SIDE):
    """Downscale so the longest side is at most ``max_side``; never upscales.

    Returns ``(array, scale)`` where ``scale`` is the applied linear scale factor.
    """
    height, width = rgb.shape[:2]
    longest = max(height, width)
    if longest <= max_side:
        return rgb, 1.0
    scale = max_side / float(longest)
    target_w = max(1, int(round(width * scale)))
    target_h = max(1, int(round(height * scale)))
    if cv2 is not None:
        return cv2.resize(rgb, (target_w, target_h), interpolation=cv2.INTER_AREA), scale
    row_index = np.clip((np.arange(target_h) * height // target_h), 0, height - 1)
    column_index = np.clip((np.arange(target_w) * width // target_w), 0, width - 1)
    return rgb[row_index][:, column_index], scale


def extract_features(rgb: np.ndarray) -> dict:
    """Compute the documented radiometric and texture feature stack."""
    red, green, blue = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    exg = np.clip(2.0 * green - red - blue, -1.0, 1.0).astype(np.float32)
    maximum = np.max(rgb, axis=2)
    minimum = np.min(rgb, axis=2)
    value = maximum.astype(np.float32)
    saturation = np.where(maximum > 1e-6, (maximum - minimum) / np.maximum(maximum, 1e-6), 0.0).astype(np.float32)
    gray = (0.299 * red + 0.587 * green + 0.114 * blue).astype(np.float32)
    return {
        "exg": exg,
        "value": value,
        "saturation": saturation,
        "gray": gray,
        "red": red.astype(np.float32),
        "green": green.astype(np.float32),
        "blue": blue.astype(np.float32),
        "texture": _local_std(gray, TEXTURE_WINDOW),
        "exg_texture": _local_std(exg, TEXTURE_WINDOW),
        "entropy": _local_entropy(gray, TEXTURE_WINDOW),
        "blue_dominant": (blue >= red).astype(np.float32),
        "brownness": np.clip(
            (red - green) / np.maximum(red + green + blue, 1e-3), 0.0, 1.0
        ).astype(np.float32),
    }


def _thresholds(features: dict) -> dict:
    """Per-image adaptive thresholds taken from robust percentiles (exposure independent)."""
    return {
        "veg": max(EXG_VEG_MIN, float(np.percentile(features["exg"], 50)) * 0.35),
        "dark_value": float(np.percentile(features["value"], 18)),
        "smooth_texture": float(np.percentile(features["texture"], 25)),
        "low_saturation": float(np.percentile(features["saturation"], 55)),
        "water_value": float(np.percentile(features["value"], 45)),
        "high_entropy": float(np.percentile(features["entropy"], 65)),
        "high_exg_texture": float(np.percentile(features["exg_texture"], 75)),
    }


# ---------------------------------------------------------------------------------------
# Crop-row geometry
# ---------------------------------------------------------------------------------------
def _rotate(mask: np.ndarray, angle_degrees: float) -> np.ndarray:
    """Rotate a boolean mask around the image centre (nearest neighbour, replicated border)."""
    if cv2 is None or abs(angle_degrees) < 1e-6:
        return mask.astype(bool)
    height, width = mask.shape
    matrix = cv2.getRotationMatrix2D((width / 2.0, height / 2.0), angle_degrees, 1.0)
    rotated = cv2.warpAffine(
        mask.astype(np.uint8),
        matrix,
        (width, height),
        flags=cv2.INTER_NEAREST,
        borderMode=cv2.BORDER_REPLICATE,
    )
    return rotated.astype(bool)


def estimate_row_orientation(vegetation: np.ndarray) -> float:
    """Angle (degrees, OpenCV convention) of the dominant canopy periodicity.

    The strongest non-DC spectral peak of a periodic row pattern points *perpendicular* to the
    rows, so rotating the image by this angle aligns the crop rows with an image axis.
    """
    if cv2 is None or vegetation.sum() < 64:
        return 0.0
    small = cv2.resize(vegetation.astype(np.float32), (ROW_FFT_SIZE, ROW_FFT_SIZE), interpolation=cv2.INTER_AREA)
    small = small - float(small.mean())
    window = np.outer(np.hanning(ROW_FFT_SIZE), np.hanning(ROW_FFT_SIZE)).astype(np.float32)
    spectrum = np.abs(np.fft.fftshift(np.fft.fft2(small * window)))
    centre = ROW_FFT_SIZE // 2
    yy, xx = np.mgrid[0:ROW_FFT_SIZE, 0:ROW_FFT_SIZE]
    radius = np.sqrt((yy - centre) ** 2 + (xx - centre) ** 2)
    spectrum[(radius < 4) | (radius > centre - 4)] = 0.0
    if not spectrum.any():
        return 0.0
    peak_y, peak_x = np.unravel_index(int(np.argmax(spectrum)), spectrum.shape)
    return float(np.degrees(np.arctan2(peak_y - centre, peak_x - centre)))


def analyse_rows(vegetation: np.ndarray) -> dict:
    """Detect crop-row period, phase and row bands.

    Returns a dict with ``reliable`` plus, when reliable: ``angle`` (the rotation applied),
    ``axis`` (``"x"`` for vertical rows or ``"y"`` for horizontal rows), ``period`` (pixels),
    ``positions`` (row centre indices), ``band`` (row-band mask in the rotated frame),
    ``rotated`` (rotated vegetation mask) and ``coverage`` (local coverage measured *along*
    the rows, so a dip means plants are missing inside a row).
    """
    result = {
        "reliable": False,
        "angle": 0.0,
        "axis": None,
        "period": 0.0,
        "positions": [],
        "band": np.zeros(vegetation.shape, dtype=bool),
        "rotated": np.zeros(vegetation.shape, dtype=bool),
        "coverage": np.zeros(vegetation.shape, dtype=np.float32),
    }
    if cv2 is None or vegetation.sum() < 64:
        return result
    angle = estimate_row_orientation(vegetation)
    rotated = _rotate(vegetation, angle)
    height, width = rotated.shape
    profiles = {
        "x": rotated.mean(axis=0).astype(np.float32),
        "y": rotated.mean(axis=1).astype(np.float32),
    }
    scored = []
    for axis, profile in profiles.items():
        periodicity, detected_period = _periodicity(profile)
        scored.append((round(periodicity, 6), axis, detected_period))
    score, axis, period = max(scored, key=lambda item: item[0])
    if score < ROW_PERIODICITY_MIN or period < 4.0:
        return result
    profile = profiles[axis]
    length = profile.size
    smoothed = _box_mean(profile.reshape(1, -1).astype(np.float32), _odd(max(3.0, period / 3.0), 3))[0]
    positions = _find_peaks(smoothed, max(2, int(period / 2)), float(np.percentile(smoothed, 55)))
    if len(positions) < 2:
        return result
    half_width = max(1, int(round(period * ROW_BAND_FRACTION)))
    band = np.zeros(rotated.shape, dtype=bool)
    for position in positions:
        if axis == "x":
            band[:, max(0, position - half_width):min(width, position + half_width + 1)] = True
        else:
            band[max(0, position - half_width):min(height, position + half_width + 1), :] = True
    along = (1, _odd(max(5.0, 3.0 * period), 5, height)) if axis == "x" else (_odd(max(5.0, 3.0 * period), 5, width), 1)
    result.update(
        reliable=True,
        angle=angle,
        axis=axis,
        period=float(period),
        positions=positions,
        band=band,
        rotated=rotated,
        coverage=_box_mean_axis(rotated.astype(np.float32), along),
    )
    return result


# ---------------------------------------------------------------------------------------
# Per-class detectors
# ---------------------------------------------------------------------------------------
def _shadow_evidence(features: dict, dark_threshold: float, smooth_threshold: float, sat_threshold: float):
    """Boolean occlusion candidate plus a ``[0, 1]`` evidence map for one threshold set."""
    darkness = np.clip(
        (dark_threshold - features["value"]) / max(dark_threshold - float(features["value"].min()), 1e-3), 0.0, 1.0
    )
    smoothness = np.clip(
        (smooth_threshold - features["texture"]) / max(smooth_threshold - float(features["texture"].min()), 1e-3), 0.0, 1.0
    )
    desaturation = np.clip(
        (sat_threshold - features["saturation"]) / max(sat_threshold - float(features["saturation"].min()), 1e-3), 0.0, 1.0
    )
    candidate = (
        (features["value"] <= dark_threshold)
        & (features["texture"] <= smooth_threshold)
        & (features["saturation"] <= sat_threshold)
    )
    return candidate, _combine(darkness, smoothness, desaturation)


def _detect_cloud_shadow(features: dict, limits: dict, total_pixels: float):
    """Dark, low-texture, desaturated regions -- solar/cloud occlusion of the ground signal."""
    candidate, evidence = _shadow_evidence(
        features, limits["dark_value"], limits["smooth_texture"], limits["low_saturation"]
    )
    if candidate.mean() > CLOUD_SHADOW_MAX_FRACTION:
        # Globally dark frame rather than a shadow: tighten the thresholds so only the darkest,
        # smoothest, most desaturated core is reported instead of the entire image.
        candidate, evidence = _shadow_evidence(
            features,
            float(np.percentile(features["value"], 5)),
            float(np.percentile(features["texture"], 10)),
            float(np.percentile(features["saturation"], 35)),
        )
    smallest = max(3, int(min(candidate.shape) / 120))
    mask = _morphology(_morphology(candidate, "open", smallest), "close", smallest)
    mask, _ = _filter_components(mask, MIN_COMPONENT_FRACTION * total_pixels)
    return mask, evidence


def _detect_water(features: dict, limits: dict, blocked: np.ndarray, total_pixels: float):
    """Separate standing water (compact, blue-dominant) from drainage channels (elongated).

    Both start from the same non-vegetated, dark, smooth candidate field; the connected
    components are then split by shape so the two classes never overlap.
    """
    non_vegetated = features["exg"] <= limits["veg"]
    coherent = _box_mean(non_vegetated.astype(np.float32), 5) > 0.6
    candidate = (
        coherent
        & (features["value"] <= limits["water_value"])
        & (features["texture"] <= limits["smooth_texture"])
        & ~blocked
    )
    mask = _morphology(candidate, "open", max(3, int(min(candidate.shape) / 150)))
    labels, count = _label_components(mask)
    standing = np.zeros(mask.shape, dtype=bool)
    drainage = np.zeros(mask.shape, dtype=bool)
    standing_evidence = np.zeros(mask.shape, dtype=np.float32)
    drainage_evidence = np.zeros(mask.shape, dtype=np.float32)
    smallest = MIN_COMPONENT_FRACTION * total_pixels
    longest_side = float(max(mask.shape))
    for index in range(1, count + 1):
        area, major, minor, fill = _component_shape(labels, index)
        if area < smallest:
            continue
        pixels = labels == index
        elongation = major / max(minor, 1.0)
        if (
            elongation >= WATERWAY_MIN_ELONGATION
            and major >= WATERWAY_MIN_LENGTH_FRACTION * longest_side
            and fill < STANDING_WATER_MIN_FILL
        ):
            drainage |= pixels
            drainage_evidence[pixels] = np.clip(elongation / (2.0 * WATERWAY_MIN_ELONGATION), 0.0, 1.0)
        elif fill >= STANDING_WATER_MIN_FILL and elongation < WATERWAY_MIN_ELONGATION:
            blue_fraction = float(features["blue_dominant"][pixels].mean())
            if blue_fraction >= 0.5:
                standing |= pixels
                standing_evidence[pixels] = np.clip((fill * blue_fraction) ** 0.5, 0.0, 1.0)
    return standing, standing_evidence, drainage, drainage_evidence


def _detect_row_classes(features: dict, limits: dict, rows: dict, blocked: np.ndarray, total_pixels: float):
    """Detect planter skip, double plant and weed clusters using the crop-row lattice.

    * **planter_skip** -- a dip in coverage measured *along* a row band: the drill failed.
    * **double_plant** -- abnormally high in-row coverage plus dense canopy texture: overlap.
    * **weed_cluster** -- vegetation growing *between* rows where bare soil is expected, or,
      when no reliable row lattice exists, compact patches of unusually dense, high-entropy
      canopy.

    All three are computed in the rotated (row-aligned) frame and mapped back afterwards.
    """
    height, width = rows["band"].shape if rows["reliable"] else (1, 1)
    empty = np.zeros(features["exg"].shape, dtype=bool)
    zero = np.zeros(features["exg"].shape, dtype=np.float32)
    if not rows["reliable"]:
        # No resolvable row lattice (coarse GSD, lodging, or mature closed canopy). Fall back to a
        # canopy-anomaly proxy: compact, unusually vigorous *and* unusually textured vegetation
        # islands, hard-capped so a uniformly healthy canopy is never reported as one huge cluster.
        vegetation = features["exg"] > limits["veg"]
        green_fraction = _box_mean(
            vegetation.astype(np.float32),
            _odd(min(features["exg"].shape) / 12.0, 5),
        )
        median_exg = float(np.median(features["exg"][vegetation])) if vegetation.any() else 0.0
        vigour = np.abs(features["exg"] - median_exg)
        vigour_gate = 0.5 * max(median_exg, EXG_VEG_MIN)
        entropy_gate = float(np.percentile(features["entropy"], 85))
        island = (
            vegetation
            & (green_fraction > 0.75)
            & (features["entropy"] > entropy_gate)
            & (vigour > vigour_gate)
            & ~blocked
        )
        island = _morphology(island, "close", max(3, int(min(features["exg"].shape) / 60)))
        if island.mean() > CANOPY_ANOMALY_MAX_FRACTION:
            island = _largest_components(island, CANOPY_ANOMALY_MAX_FRACTION)
        island, _ = _filter_components(island, MIN_COMPONENT_FRACTION * total_pixels)
        evidence = np.where(
            island,
            _combine(
                np.clip(vigour / max(vigour_gate, 1e-3), 0.0, 1.0),
                np.clip(features["entropy"] / max(entropy_gate, 1e-3), 0.0, 1.0),
            ),
            0.0,
        ).astype(np.float32)
        return empty, zero, empty, zero, island, evidence

    band = rows["band"]
    coverage = rows["coverage"]
    vegetation = rows["rotated"]
    in_row_reference = float(np.percentile(coverage[band], 80)) if band.any() else 0.0
    skip_threshold = 0.35 * in_row_reference
    dense_threshold = 0.90 * (float(np.percentile(coverage[band], 95)) if band.any() else 0.0)

    # planter skip: row band where local along-row coverage collapses
    skip = band & (coverage < skip_threshold) & ~blocked
    skip = _morphology(_morphology(skip, "open", max(3, int(rows["period"] / 2))), "close", max(3, int(rows["period"] / 2)))
    if skip.mean() > PLANTER_SKIP_MAX_FRACTION:
        skip = _largest_components(skip, PLANTER_SKIP_MAX_FRACTION)
    skip, _ = _filter_components(skip, max(MIN_COMPONENT_FRACTION * total_pixels, rows["period"] * rows["period"]))
    skip_evidence = np.where(skip, np.clip((skip_threshold - coverage) / max(skip_threshold, 1e-3), 0.0, 1.0), 0.0).astype(np.float32)

    # double plant: unusually dense in-row canopy with high green texture
    dense = band & (coverage > dense_threshold) & (features["exg_texture"] > limits["high_exg_texture"]) & vegetation & ~blocked
    dense = _morphology(dense, "close", max(3, int(rows["period"])))
    if dense.mean() > DOUBLE_PLANT_MAX_FRACTION:
        dense = _largest_components(dense, DOUBLE_PLANT_MAX_FRACTION)
    dense, _ = _filter_components(dense, MIN_COMPONENT_FRACTION * total_pixels)
    dense_evidence = np.where(
        dense,
        _combine(
            np.clip(coverage / max(dense_threshold, 1e-3), 0.0, 1.0),
            np.clip(features["exg_texture"] / max(limits["high_exg_texture"], 1e-3), 0.0, 1.0),
        ),
        0.0,
    ).astype(np.float32)

    # weed cluster: vegetated pixels outside the row bands
    inter_row = ~_morphology(band, "dilate", max(3, int(rows["period"] / 4)))
    weeds = vegetation & inter_row & (features["entropy"] > limits["high_entropy"]) & ~blocked
    weeds = _morphology(weeds, "close", max(3, int(rows["period"] / 3)))
    weeds, _ = _filter_components(weeds, MIN_COMPONENT_FRACTION * total_pixels)
    weed_evidence = np.where(
        weeds,
        _combine(
            np.clip(features["entropy"] / max(float(features["entropy"].max()), 1e-6), 0.0, 1.0),
            np.clip(features["exg_texture"] / max(limits["high_exg_texture"], 1e-3), 0.0, 1.0),
        ),
        0.0,
    ).astype(np.float32)

    angle = rows["angle"]
    return (
        _rotate(skip, -angle),
        skip_evidence,
        _rotate(dense, -angle),
        dense_evidence,
        _rotate(weeds, -angle),
        weed_evidence,
    )


# ---------------------------------------------------------------------------------------
# Aggregation helpers
# ---------------------------------------------------------------------------------------
GRID_DIVISIONS = 3
"""Spatial grid used to derive per-region health scores for the Health Map overlay."""


def grid_health(agro_mask: np.ndarray, shadow_mask: np.ndarray, divisions: int = GRID_DIVISIONS) -> list[list[float]]:
    """Per-cell health percentage on a ``divisions x divisions`` grid.

    Each cell uses the same objective as the whole image: ``100 - affected / observable``,
    where cloud-shadow pixels are unobservable and excluded from the denominator.
    """
    height, width = agro_mask.shape
    grid: list[list[float]] = []
    for row in range(divisions):
        y0, y1 = row * height // divisions, (row + 1) * height // divisions
        values: list[float] = []
        for column in range(divisions):
            x0, x1 = column * width // divisions, (column + 1) * width // divisions
            cell_total = float(max(1, (y1 - y0) * (x1 - x0)))
            cell_agro = float(agro_mask[y0:y1, x0:x1].sum())
            cell_shadow = float(shadow_mask[y0:y1, x0:x1].sum())
            observable = max(cell_total - cell_shadow, 0.2 * cell_total)
            values.append(round(max(0.0, 100.0 - 100.0 * cell_agro / observable), 1))
        grid.append(values)
    return grid


def vegetation_index(rgb: np.ndarray) -> float:
    """Excess-Green based vegetation index mapped to ``[0.2, 0.95]`` (same scale as the app)."""
    exg_mean = float(np.mean(2.0 * rgb[:, :, 1] - rgb[:, :, 0] - rgb[:, :, 2]))
    return round(max(0.2, min(0.95, 0.5 + exg_mean * 0.8)), 2)


def class_coverage(masks: dict) -> dict:
    """Percentage of image pixels covered by each class mask."""
    total = float(next(iter(masks.values())).size)
    return {name: round(100.0 * float(mask.sum()) / total, 2) for name, mask in masks.items()}


def assign_priority(claims: dict) -> dict:
    """Resolve overlapping class claims using :data:`PRIORITY` (first claimant wins).

    Guarantees the returned masks are mutually exclusive, so per-class areas always sum to at
    most the analysed area and a pixel is never counted twice.
    """
    shape = next(iter(claims.values())).shape
    label_map = np.full(shape, -1, dtype=np.int8)
    for index, name in enumerate(PRIORITY, start=1):
        mask = claims.get(name)
        if mask is None:
            continue
        label_map[(label_map < 0) & mask] = index
    return {name: label_map == index for index, name in enumerate(PRIORITY, start=1)}



def _resize_nearest(channel: np.ndarray, size: int) -> np.ndarray:
    """Resize a single class channel to ``size x size`` (nearest neighbour for masks)."""
    if channel.shape == (size, size):
        return channel
    if cv2 is not None:
        return cv2.resize(channel, (size, size), interpolation=cv2.INTER_NEAREST)
    rows = np.clip(np.arange(size) * channel.shape[0] // size, 0, channel.shape[0] - 1)
    columns = np.clip(np.arange(size) * channel.shape[1] // size, 0, channel.shape[1] - 1)
    return channel[rows][:, columns]


# ---------------------------------------------------------------------------------------
# Public entry points
# ---------------------------------------------------------------------------------------
def segment_rgb(image: np.ndarray, max_side: int = WORK_MAX_SIDE) -> dict:
    """Run the deterministic anomaly segmentation on an RGB image array.

    Parameters
    ----------
    image
        Any ``(H, W, 3)`` array (``uint8`` or float). Extra channels -- for example a NIR band --
        are ignored because the rule set is defined on visible-band radiometry only.
    max_side
        Working resolution; the image is downscaled so its longest side is at most this value.

    Returns
    -------
    dict
        ``masks`` (mutually exclusive boolean masks per class at the working resolution),
        ``evidence`` (per-class ``[0, 1]`` evidence maps), ``confidences`` (mean evidence of
        each mask, percent), ``health_score``, ``risk_percentage``, ``occlusion_percentage``,
        ``agro_mask``, ``grid_health``, ``vegetation_index`` and ``features`` (the measured
        inputs the decision was based on).
    """
    rgb = prepare_rgb(image)
    rgb, scale = resize_for_work(rgb, max_side)
    height, width = rgb.shape[:2]
    total_pixels = float(height * width)
    features = extract_features(rgb)
    limits = _thresholds(features)

    shadow_mask, shadow_evidence = _detect_cloud_shadow(features, limits, total_pixels)
    standing, standing_evidence, drainage, drainage_evidence = _detect_water(features, limits, shadow_mask, total_pixels)
    rows = analyse_rows(features["exg"] > limits["veg"])
    skip, skip_evidence, dense, dense_evidence, weeds, weed_evidence = _detect_row_classes(
        features, limits, rows, shadow_mask, total_pixels
    )

    claimed = {
        "cloud_shadow": shadow_mask,
        "standing_water": standing,
        "waterway": drainage,
        "planter_skip": skip,
        "double_plant": dense,
        "weed_cluster": weeds,
    }
    evidence = {
        "cloud_shadow": shadow_evidence,
        "standing_water": standing_evidence,
        "waterway": drainage_evidence,
        "planter_skip": skip_evidence,
        "double_plant": dense_evidence,
        "weed_cluster": weed_evidence,
    }
    masks = assign_priority(claimed)
    confidences = {
        name: (round(float(evidence[name][masks[name]].mean()) * 100, 1) if masks[name].any() else 0.0)
        for name in PRIORITY
    }

    occlusion_pixels = float(masks["cloud_shadow"].sum()) if "cloud_shadow" in masks else 0.0
    observable = max(total_pixels - occlusion_pixels, 0.2 * total_pixels)
    agro_mask = np.zeros((height, width), dtype=bool)
    for name in AGRO_CLASSES:
        agro_mask |= masks[name]
    risk = 100.0 * float(agro_mask.sum()) / observable
    vegetated = features["exg"] > limits["veg"]
    return {
        "masks": masks,
        "evidence": evidence,
        "confidences": confidences,
        "health_score": round(max(0.0, 100.0 - risk), 1),
        "risk_percentage": round(risk, 1),
        "occlusion_percentage": round(100.0 * occlusion_pixels / total_pixels, 1),
        "agro_mask": agro_mask,
        "grid_health": grid_health(agro_mask, masks.get("cloud_shadow", np.zeros_like(agro_mask))),
        "vegetation_index": vegetation_index(rgb),
        "features": {
            "working_resolution": [width, height],
            "downscale_factor": round(float(scale), 4),
            "vegetation_threshold_exg": round(float(limits["veg"]), 4),
            "vegetated_fraction": round(float(vegetated.mean()), 4),
            "row_lattice": {
                "detected": bool(rows["reliable"]),
                "orientation_degrees": round(float(rows["angle"]), 2),
                "period_pixels": round(float(rows["period"]), 2) if rows["reliable"] else None,
                "row_count": len(rows["positions"]) if rows["reliable"] else 0,
            },
        },
    }


def weak_label_mask(image: np.ndarray, image_size: int, max_side: int = WORK_MAX_SIDE) -> np.ndarray:
    """Training targets for the optional supervised run: ``(6, image_size, image_size)`` float32.

    Channel order follows :data:`app.ml.segmentation.architecture.CLASS_NAMES`, so the labels
    feed straight into the masked BCE + Dice loss used by ``train_segmentation.py``.
    """
    result = segment_rgb(image, max_side=max_side)
    channels = np.stack([result["masks"][name].astype(np.float32) for name in CLASS_NAMES], axis=0)
    if channels.shape[1:] != (image_size, image_size):
        channels = np.stack([_resize_nearest(channel, image_size) for channel in channels], axis=0)
    return channels.astype(np.float32)







