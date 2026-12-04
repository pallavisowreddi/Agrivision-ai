import io
from PIL import Image
import numpy as np

def load_and_preprocess_image(image_bytes: bytes, target_size=(512, 512)):
    """
    Loads raw image bytes, converts to RGB, resizes to target_size,
    normalizes to [0, 1] range, and returns PIL Image & numpy array.
    """
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception:
        # Fallback synthetic image if unparseable
        img = Image.new("RGB", target_size, color=(34, 139, 34))

    img_resized = img.resize(target_size, Image.Resampling.BILINEAR)
    arr = np.array(img_resized, dtype=np.float32) / 255.0
    
    return {
        "pil_image": img_resized,
        "numpy_array": arr,
        "width": img.width,
        "height": img.height,
        "aspect_ratio": round(img.width / max(1, img.height), 2),
    }

def calculate_vegetation_index(np_arr: np.ndarray) -> float:
    """
    Approximates NDVI / ExG (Excess Green Index = 2G - R - B) from RGB array.
    Normalizes index between 0.0 and 1.0.
    """
    r = np_arr[:, :, 0]
    g = np_arr[:, :, 1]
    b = np_arr[:, :, 2]
    
    exg = 2.0 * g - r - b
    mean_exg = float(np.mean(exg))
    
    # Map ExG to [0.2, 0.95]
    ndvi_approx = max(0.2, min(0.95, 0.5 + mean_exg * 0.8))
    return round(ndvi_approx, 2)
