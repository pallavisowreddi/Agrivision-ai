#!/usr/bin/env python3
"""
AgriVision AI — Unified Single Server Launcher
==============================================
Runs the fully integrated AgriVision AI application on localhost.

Usage:
    python start_unified_agrivision.py
"""

import os
import sys
import subprocess
import time

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    dist_dir = os.path.join(root_dir, "dist")
    backend_dir = os.path.join(root_dir, "backend")

    print("===============================================================")
    print("                AGRIVISION AI — SMART AGRICULTURE               ")
    print("===============================================================")
    print("Starting Unified Full-Stack Application on Localhost...")

    # Step 1: Ensure dist build exists
    if not os.path.exists(dist_dir) or not os.path.exists(os.path.join(dist_dir, "index.html")):
        print("\n[1/2] Building React frontend static bundle (npm run build)...")
        res = subprocess.run("npm run build", shell=True, cwd=root_dir)
        if res.returncode != 0:
            print("❌ Frontend build failed. Please fix compilation errors.")
            sys.exit(1)
        print("✓ React frontend build complete.")
    else:
        print("\n[1/2] Verified existing frontend bundle in dist/")

    # Step 2: Launch FastAPI Unified Server
    print("\n[2/2] Launching Unified AgriVision AI Server on http://127.0.0.1:8000 ...")
    print("  • Web UI:        http://127.0.0.1:8000/")
    print("  • API Specs:     http://127.0.0.1:8000/docs")
    print("  • Telemetry WS:  ws://127.0.0.1:8000/ws/field/f-101\n")

    env = os.environ.copy()
    env["PYTHONPATH"] = backend_dir + os.pathsep + env.get("PYTHONPATH", "")

    cmd = [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]
    try:
        subprocess.run(cmd, cwd=backend_dir, env=env)
    except KeyboardInterrupt:
        print("\nStopping AgriVision AI server. Goodbye!")

if __name__ == "__main__":
    main()
