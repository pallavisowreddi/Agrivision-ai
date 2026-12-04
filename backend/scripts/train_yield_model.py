import os
import pickle
import numpy as np
from sklearn.ensemble import RandomForestRegressor

os.makedirs("backend/models", exist_ok=True)

# Generate 2500 agronomic calibration samples
np.random.seed(42)
n_samples = 2500

base_vals = np.random.choice([4.8, 3.7, 2.9, 4.2, 2.1, 3.2, 3.5], size=n_samples)
rainfall = np.random.uniform(300, 1200, size=n_samples) # mm
temp = np.random.uniform(15, 38, size=n_samples) # C
fert = np.random.uniform(40, 220, size=n_samples) # kg/ha
pest = np.random.uniform(0.5, 5.0, size=n_samples) # kg/ha
health_score = np.random.uniform(40, 100, size=n_samples) # %
affected_pct = np.clip(100 - health_score + np.random.normal(0, 3, size=n_samples), 0, 60) # %

# Realistic Agronomic Yield Target (tons/hectare)
rain_factor = np.clip((rainfall - 300) / 500.0, 0.6, 1.25)
temp_factor = np.where((temp >= 20) & (temp <= 28), 1.1, 0.9)
fert_factor = np.clip(fert / 140.0, 0.7, 1.2)
health_factor = (health_score / 100.0) ** 1.2
anomaly_penalty = np.clip(1.0 - (affected_pct / 100.0) * 0.8, 0.4, 1.0)

yields = base_vals * rain_factor * temp_factor * fert_factor * health_factor * anomaly_penalty
noise = np.random.normal(0, 0.15, size=n_samples)
y = np.clip(yields + noise, 0.8, 12.0)

X = np.column_stack([base_vals, rainfall, temp, fert, pest, health_score, affected_pct])

model = RandomForestRegressor(n_estimators=60, max_depth=10, random_state=42)
model.fit(X, y)

model_path = "backend/models/yield_model_v1.pkl"
with open(model_path, "wb") as f:
    pickle.dump(model, f)

print(f"Trained & serialized yield model to {model_path} successfully!")
