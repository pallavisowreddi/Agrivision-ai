from datetime import datetime, timezone, timedelta
from uuid import uuid4
from app.database import SessionLocal, init_db
from app.models.db_models import (
    FieldModel,
    FieldAnalysisModel,
    HealthZoneModel,
    DiseasePredictionModel,
    YieldPredictionModel,
    AssistantMessageModel
)

def seed():
    init_db()
    db = SessionLocal()

    # 1. Update or create North Valley
    f1 = db.query(FieldModel).filter(FieldModel.name == "North Valley").first()
    if not f1:
        f1 = FieldModel(
            id=f"field-{uuid4().hex[:12]}",
            name="North Valley",
            crop="Maize",
            location="Story County, Iowa",
            area=12.5,
            latitude=42.0308,
            longitude=-93.6319,
            location_accuracy=4.2,
            area_source="Drone Survey GIS",
            created_at=datetime.now(timezone.utc) - timedelta(days=14),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(f1)
        db.commit()
        db.refresh(f1)

    # 2. Add Midwest Soybean Parcel
    f2 = db.query(FieldModel).filter(FieldModel.name == "Midwest Soybean Parcel").first()
    if not f2:
        f2 = FieldModel(
            id=f"field-{uuid4().hex[:12]}",
            name="Midwest Soybean Parcel",
            crop="Soybean",
            location="Champaign County, Illinois",
            area=18.2,
            latitude=40.1164,
            longitude=-88.2434,
            location_accuracy=3.8,
            area_source="Satellite RTK",
            created_at=datetime.now(timezone.utc) - timedelta(days=21),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(f2)
        db.commit()
        db.refresh(f2)

    # 3. Add Prairie Winter Wheat Basin
    f3 = db.query(FieldModel).filter(FieldModel.name == "Prairie Winter Wheat Basin").first()
    if not f3:
        f3 = FieldModel(
            id=f"field-{uuid4().hex[:12]}",
            name="Prairie Winter Wheat Basin",
            crop="Winter Wheat",
            location="Sedgwick County, Kansas",
            area=25.0,
            latitude=37.6872,
            longitude=-97.3301,
            location_accuracy=5.0,
            area_source="Cadastral Boundary",
            created_at=datetime.now(timezone.utc) - timedelta(days=30),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(f3)
        db.commit()
        db.refresh(f3)

    # Seed Field Analyses
    fields_data = [
        (f1, 94.8, 5.2, 11.85, 0.65, "weed_cluster", "Weed Cluster (Dense)"),
        (f2, 89.2, 10.8, 16.23, 1.97, "standing_water", "Standing Water"),
        (f3, 96.5, 3.5, 24.12, 0.88, "planter_skip", "Planter Skip"),
    ]

    for field, health_score, risk_pct, healthy_ha, affected_ha, anomaly_type, anomaly_label in fields_data:
        # Check if analysis exists
        existing_fa = db.query(FieldAnalysisModel).filter(FieldAnalysisModel.field_id == field.id).first()
        if not existing_fa:
            analysis_id = f"fa-{uuid4().hex[:12]}"
            analysis_dict = {
                "healthScore": health_score,
                "riskPercentage": risk_pct,
                "healthyAreaHectares": healthy_ha,
                "affectedAreaHectares": affected_ha,
                "totalAreaHectares": field.area,
                "observableAreaPercentage": 100.0,
                "occlusionPercentage": 0.0,
                "vegetationIndex": round(0.40 + (health_score / 200.0), 2),
                "anomalies": [
                    {
                        "type": anomaly_type,
                        "label": anomaly_label,
                        "confidence": 92.4,
                        "areaHectares": affected_ha,
                        "areaPercentage": risk_pct,
                        "color": "#ef4444" if anomaly_type == "weed_cluster" else "#3b82f6" if anomaly_type == "standing_water" else "#f59e0b",
                        "description": f"Verified {anomaly_label} spatial cluster affecting vegetative vigor.",
                        "affectsHealthScore": True,
                    }
                ],
                "summary": f"Field analysis for {field.name} indicates {health_score}% overall canopy health with {risk_pct}% affected area.",
                "recommendations": [
                    f"Scout flagged {anomaly_label.lower()} zones on foot within 48 hours.",
                    "Optimize irrigation scheduling and verify tile drainage outlets."
                ],
                "actionableTips": [
                    "Perform localized spot treatment rather than broad broadcast application.",
                    "Log drone flight telemetry after major weather events."
                ],
                "analysisSource": "rgb_radiometric_segmentation_v1",
                "modelEvaluated": True,
                "modelMetrics": {
                    "mIoU": 0.742,
                    "precision": 0.881,
                    "recall": 0.824,
                    "dice": 0.852
                }
            }
            db.add(FieldAnalysisModel(
                id=analysis_id,
                field_id=field.id,
                health_score=health_score,
                risk_percentage=risk_pct,
                affected_area=affected_ha,
                healthy_area=healthy_ha,
                analysis_json=analysis_dict,
                created_at=datetime.now(timezone.utc) - timedelta(days=2),
            ))

        # Seed Health Zones (for Health Map)
        existing_hz = db.query(HealthZoneModel).filter(HealthZoneModel.field_id == field.id).first()
        if not existing_hz and field.latitude and field.longitude:
            lat, lon = field.latitude, field.longitude
            delta = 0.003
            coords = [
                [lat - delta, lon - delta],
                [lat - delta, lon + delta],
                [lat + delta, lon + delta],
                [lat + delta, lon - delta],
                [lat - delta, lon - delta]
            ]
            db.add(HealthZoneModel(
                id=f"hz-{uuid4().hex[:12]}",
                field_id=field.id,
                zone_type="healthy" if health_score >= 75 else "moderate_risk",
                score=health_score,
                geometry_json={
                    "name": f"{field.name} Primary Sector",
                    "areaHa": field.area,
                    "coordinates": coords,
                    "anomalyType": anomaly_type,
                    "details": f"Health Score: {health_score}%. Primary condition: {anomaly_label}.",
                    "overlaySource": "analysis-derived",
                }
            ))

        # Seed Disease Prediction if none
        existing_dis = db.query(DiseasePredictionModel).filter(DiseasePredictionModel.field_id == field.id).first()
        if not existing_dis:
            if field.crop == "Maize":
                dis_name = "Northern Corn Leaf Blight (Exserohilum turcicum)"
                risk_lvl = "High"
            elif field.crop == "Soybean":
                dis_name = "Frogeye Leaf Spot (Cercospora sojina)"
                risk_lvl = "Moderate"
            else:
                dis_name = "Stripe Rust / Yellow Rust (Puccinia striiformis)"
                risk_lvl = "High"

            db.add(DiseasePredictionModel(
                id=f"dis-{uuid4().hex[:12]}",
                field_id=field.id,
                crop_type=field.crop,
                disease=dis_name,
                confidence=94.5,
                risk_level=risk_lvl,
                recommendation_json={
                    "disease": dis_name,
                    "cropType": field.crop,
                    "confidence": 94.5,
                    "riskLevel": risk_lvl,
                    "possibleSymptoms": [
                        "Characteristic necrotic foliar lesions with chlorotic yellow halo",
                        "Loss of active photosynthetic green surface area"
                    ],
                    "recommendedAction": [
                        "Apply labeled protective or systemic fungicide according to canopy threshold guidelines.",
                        "Inspect underside of leaves in adjacent rows for early fungal sporulation."
                    ],
                    "preventiveMeasures": [
                        "Plant certified disease-resistant hybrid seed varieties.",
                        "Maintain seasonal crop rotation with non-host cultivars."
                    ],
                    "modelName": "AgriVision-Pathology-ResNet50-DL (v2.4)",
                    "createdAt": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
                },
                created_at=datetime.now(timezone.utc) - timedelta(days=1),
            ))

        # Seed Yield Prediction if none
        existing_yp = db.query(YieldPredictionModel).filter(YieldPredictionModel.field_id == field.id).first()
        if not existing_yp:
            base_yield = 4.8 if field.crop == "Maize" else 2.9 if field.crop == "Soybean" else 3.7
            pred_yield = round(base_yield * (health_score / 100.0) * 1.05, 2)
            db.add(YieldPredictionModel(
                id=f"yp-{uuid4().hex[:12]}",
                field_id=field.id,
                crop=field.crop,
                predicted_yield=pred_yield,
                unit="tons/hectare",
                features_json={
                    "fieldId": field.id,
                    "crop": field.crop,
                    "stateRegion": field.location,
                    "season": "Whole Year",
                    "areaHectares": field.area,
                    "rainfallMm": 720,
                    "temperatureCelsius": 23.5,
                    "fertilizerKgPerHa": 135,
                    "pesticideKgPerHa": 2.2,
                    "healthScore": health_score,
                    "affectedAreaPercent": risk_pct,
                    "predictedYield": pred_yield,
                    "estimatedTotalProductionTons": round(pred_yield * field.area, 1),
                },
                created_at=datetime.now(timezone.utc) - timedelta(days=1),
            ))

    db.commit()
    db.close()
    print("Database seeded with sample fields, analyses, health zones, and pathology records successfully!")

if __name__ == "__main__":
    seed()
