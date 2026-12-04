import os

def get_device():
    """
    Returns optimal compute device for ML inference/training.
    Falls back to CPU safely if CUDA is unavailable.
    """
    try:
        import torch
        if torch.cuda.is_available():
            return "cuda"
    except ImportError:
        pass
    return "cpu"
