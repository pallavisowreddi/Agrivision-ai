# AgriVision AI — AI-Based Smart Crop Disease Detection & Yield Prediction Using Drone Images

[![Academic B.Tech Project](https://img.shields.io/badge/Project-Academic%20B.Tech%20Deep%20Learning-emerald)](https://github.com/SHI-Labs/Agriculture-Vision)
[![Live App](https://img.shields.io/badge/Live%20App-agrivision--ai--wine.vercel.app-00C7B7)](https://agrivision-ai-wine.vercel.app/)
[![React 18](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%20%2B%20TypeScript-blue)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python%203.14-009688)](https://fastapi.tiangolo.com/)
[![Agriculture-Vision](https://img.shields.io/badge/Dataset-Agriculture--Vision%202019-green)](https://github.com/SHI-Labs/Agriculture-Vision)

**Live Application:** https://agrivision-ai-wine.vercel.app/

---

## 🌾 Problem Statement & Objectives
Modern precision agriculture relies heavily on aerial monitoring to identify crop stress before loss occurs. **AgriVision AI** is an academic B.Tech Deep Learning web application designed to process agricultural drone imagery, perform spatial anomaly segmentation, diagnose crop leaf pathology, model yield potential without target leakage, and provide living AI assistant guidance.

### Key Features
1. **Field Analysis:** Upload aerial drone images for pixel-level anomaly segmentation (Cloud Shadow, Double Plant, Planter Skip, Standing Water, Waterway, Weed Cluster).
2. **Field Health Assessment:** Compute field health score (0–100%), risk percentage, vegetation index (NDVI approximation), and affected vs healthy acreage.
3. **Disease Detection:** Leaf-level pathology diagnostic model (Northern Corn Leaf Blight, Asian Soybean Rust, Stripe Rust) with confidence scoring and treatment advice.
4. **Yield Prediction:** Agronomic regression regressor (Random Forest / XGBoost) combining climate data, fertigation inputs, and image-derived health metrics.
5. **Field Health Map:** Interactive Leaflet GIS maps featuring color-coded polygon health zones (Healthy, Moderate Risk, High Risk, Critical).
6. **Live Field Map:** Real-time drone flight path tracking, scanning radar beam animation, and live telemetry feed via WebSockets.
7. **Living AI Assistant:** Interactive 3D/animated robot assistant powered by FastAPI backend chat service with floating speech bubbles and live metric readouts.
8. **Automated Reports:** Full printable field audit report previews with findings, recommendations, and PDF export capabilities.
9. **Dashboard Analytics:** Interactive analytics powered by Recharts (Health trends, anomaly distribution pie chart, yield comparisons, activity log).

---

## ⚙️ Architecture & Tech Stack

### Frontend
- **Framework:** React 18, Vite, TypeScript
- **Styling:** Tailwind CSS v3, Glassmorphism, Custom Keyframe Animations
- **Icons:** Lucide React
- **Charts:** Recharts
- **Maps:** Leaflet & React-Leaflet
- **HTTP & Router:** Axios, React Router DOM v6

### Backend
- **API Engine:** Python 3.14, FastAPI, Uvicorn
- **Database:** SQLite (SQLAlchemy ORM, migration-ready for PostgreSQL)
- **Real-Time Feed:** WebSockets (`/ws/field/{field_id}`)
- **ML & Analytics:** PyTorch, Torchvision, Scikit-learn, NumPy, OpenCV, Pillow

---

## 📂 Repository Structure

```
AGRIVISION_AI/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
│
├── src/
│   ├── assets/
│   │   ├── backgrounds/          # Homepage, Dashboard, Analysis, Map background assets
│   │   └── ai-assistant/         # Living robot assets & HTML prototype
│   ├── components/
│   │   ├── layout/               # Navbar, Footer, MainLayout
│   │   ├── common/               # Loader, DemoModeBadge, HealthScoreRing, ModelStatusBadge
│   │   ├── landing/              # Landing hero and features
│   │   └── ai-assistant/         # AIAssistantRobot, ChatInterface, FieldInsightsPanel
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Dashboard.tsx
│   │   ├── FieldAnalysis.tsx
│   │   ├── DiseaseDetection.tsx
│   │   ├── YieldPrediction.tsx
│   │   ├── HealthMap.tsx
│   │   ├── LiveMap.tsx
│   │   ├── AIAssistantPage.tsx
│   │   └── Reports.tsx
│   ├── services/                 # API client, Field, Disease, Yield, Telemetry, Report services
│   ├── types/                    # TypeScript interfaces
│   ├── index.css
│   └── main.tsx
│
└── backend/
    ├── app/
    │   ├── main.py               # FastAPI entry point
    │   ├── database.py           # SQLAlchemy setup
    │   ├── api/                  # REST routers for all endpoints
    │   ├── models/               # Database tables
    │   ├── schemas/              # Pydantic validation schemas
    │   └── ml/                   # Preprocessing, Segmentation, Pathology & Regressor ML stubs
    ├── data/                     # Raw, processed, and sample dataset tiles
    ├── requirements.txt
    └── README.md
```

---

## 🎓 Academic Disclosures & Dataset Notice

1. **Agriculture-Vision Dataset (SHI-Labs, 2019):**
   - Agriculture-Vision is an aerial farmland pattern & anomaly dataset containing 21,061 images with RGB + NIR channels.
   - It is used specifically for aerial field anomaly segmentation (Cloud Shadow, Double Plant, Planter Skip, Standing Water, Waterway, Weed Cluster).
   - It is **not** a plant disease dataset. Plant leaf disease classification is handled separately.
2. **Target Leakage Prevention:**
   - Yield (tons/hectare) is modeled strictly as an independent target. Total Production is computed downstream ($Yield \times Area$). Historical Production is excluded from regressor features to prevent target leakage.
3. **Demo Mode:**
   - When `DEMO_MODE=true` is enabled, the system displays clearly labeled illustrative results for demonstration without pretending simulated data is hardware telemetry.

---

## 🚀 How to Run

### 1. Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Production build
npm run build
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install backend dependencies
pip install -r requirements.txt

# Run FastAPI backend server
uvicorn app.main:app --reload --port 8000
```

---

## 📜 License & Acknowledgments
- **Dataset:** Agriculture-Vision Challenge (SHI-Labs / UIUC, 2019).
- **Icons:** Lucide Icons.
- **License:** MIT / Academic Project Use.
