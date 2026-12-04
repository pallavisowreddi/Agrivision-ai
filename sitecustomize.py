from pathlib import Path
import sys

root_dir = Path(__file__).resolve().parent
backend_dir = root_dir / "backend"
backend_dir_str = str(backend_dir)

if backend_dir_str not in sys.path:
    sys.path.insert(0, backend_dir_str)
