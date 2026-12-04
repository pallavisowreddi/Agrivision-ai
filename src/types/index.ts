export type ModelStatus = 'MODEL_READY' | 'MODEL_LOADING' | 'MODEL_UNAVAILABLE' | 'DEMO_MODE';

export interface Field {
  id: string;
  name: string;
  crop: string;
  location: string;
  area?: number; // in hectares
  latitude?: number;
  longitude?: number;
  createdAt: string;
  updatedAt: string;
  healthScore?: number;
  lastAnalysisDate?: string;
  status?: 'healthy' | 'moderate' | 'high_risk' | 'critical';
  source?: 'database' | 'openstreetmap';
  distanceKm?: number;
  healthSource?: string;
  boundaryGeojson?: { type: string; coordinates: number[][][] } | null;
}

export type AnomalyType = 
  | 'background'
  | 'double_plant'
  | 'drydown'
  | 'endrow'
  | 'nutrient_deficiency'
  | 'planter_skip'
  | 'storm_damage'
  | 'standing_water'
  | 'waterway'
  | 'weed_cluster';

export interface AnomalyDetection {
  type: AnomalyType;
  label: string;
  confidence: number;
  areaHectares: number;
  areaPercentage: number;
  color: string;
  description: string;
}

export interface FieldAnalysisResult {
  id: string;
  fieldId: string;
  fieldName: string;
  imageUrl: string;
  maskUrl?: string;
  healthScore: number; // 0 - 100
  riskPercentage: number;
  healthyAreaHectares?: number;
  affectedAreaHectares?: number;
  totalAreaHectares?: number;
  anomalies: AnomalyDetection[];
  vegetationIndex?: number; // NDVI approximation (0.0 - 1.0)
  createdAt: string;
  modelEvaluated: boolean;
  modelMetrics?: {
    mIoU: number;
    precision: number;
    recall: number;
    dice: number;
  };
  summary?: string;
  recommendations?: string[];
  actionableTips?: string[];
  analysisSource?: string;
}

export interface DiseasePredictionResult {
  id: string;
  fieldId?: string;
  cropType: string;
  imageUrl: string;
  disease: string;
  confidence: number; // 0 - 100
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  possibleSymptoms: string[];
  recommendedAction: string[];
  preventiveMeasures: string[];
  modelName: string;
  createdAt: string;
}

export interface YieldPredictionInput {
  fieldId?: string;
  crop: string;
  stateRegion: string;
  season: 'Kharif' | 'Rabi' | 'Zaid' | 'Whole Year' | 'Summer' | 'Autumn' | 'Winter';
  areaHectares: number;
  rainfallMm: number;
  temperatureCelsius: number;
  fertilizerKgPerHa: number;
  pesticideKgPerHa: number;
  // Image-derived features
  healthScore?: number;
  affectedAreaPercent?: number;
  anomalyDensity?: number;
}

export interface YieldPredictionResult {
  id: string;
  predictedYield: number; // tons/hectare
  unit: string; // 'tons/hectare'
  estimatedTotalProductionTons: number;
  confidenceRange: {
    min: number;
    max: number;
  };
  features: YieldPredictionInput;
  contributingFactors: {
    factor: string;
    impact: number; // -1.0 to 1.0
    status: 'optimal' | 'moderate' | 'deficient' | 'excessive';
  }[];
  historicalBenchmark: {
    regionalAverage: number;
    lastYearAverage: number;
  };
  modelMetrics?: {
    r2Score: number;
    rmse: number;
    mae: number;
  };
  createdAt: string;
}

export interface HealthZone {
  id: string;
  fieldId: string;
  name: string;
  zoneType: 'healthy' | 'moderate_risk' | 'high_risk' | 'critical';
  score: number;
  areaHa: number;
  coordinates: [number, number][];
  anomalyType?: AnomalyType;
  details: string;
  overlaySource?: 'analysis-derived' | 'estimated' | 'ground-truth';
}

export interface NearbyFieldResponse {
  source: 'openstreetmap';
  available: boolean;
  message?: string;
  fields: Field[];
}

export interface DroneTelemetry {
  status: 'ONLINE' | 'SCANNING' | 'HOVERING' | 'RETURNING' | 'OFFLINE';
  isLive: boolean;
  isDemo: boolean;
  latitude?: number | null;
  longitude?: number | null;
  altitudeMeters?: number | null;
  speedKmh?: number | null;
  batteryPercent?: number | null;
  scanAreaProgressPercent?: number | null;
  currentZoneId?: string;
  lastUpdated: string;
  message?: string;
}

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  fieldId?: string;
  contextData?: {
    healthScore?: number;
    predictedYield?: number;
    detectedDisease?: string;
  };
}

export interface FieldReport {
  id: string;
  fieldId: string;
  fieldName: string;
  crop?: string;
  area?: number;
  reportType: 'field_analysis' | 'disease_detection' | 'yield_prediction' | 'comprehensive';
  analysis?: FieldAnalysisResult;
  disease?: DiseasePredictionResult;
  yieldPred?: YieldPredictionResult;
  summary: string;
  recommendations: string[];
  generatedAt: string;
  author: string;
}

export interface User {
  id: string;
  username: string;
  email?: string | null;
  full_name?: string | null;
  role?: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  message?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email?: string;
  full_name?: string;
  role?: string;
}

