import os
import sys
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

client = TestClient(app)


def test_yield_prediction_requires_field_analysis():
    payload = {
        "crop": "Maize",
        "stateRegion": "Iowa Central Basin",
        "season": "Kharif",
        "areaHectares": 42.5,
        "rainfallMm": 780,
        "temperatureCelsius": 24,
        "fertilizerKgPerHa": 180,
        "pesticideKgPerHa": 2.5,
        "healthScore": 84,
        "affectedAreaPercent": 16,
    }

    response = client.post("/api/yield/predict", json=payload)

    assert response.status_code == 422
    body = response.json()
    assert body["error"] is True
    assert body["code"] == "HTTP_ERROR"
    assert body["message"] == "A real field with a stored Field Analysis result is required before yield prediction."
