import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './components/layout/MainLayout';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import FieldAnalysis from './pages/FieldAnalysis';
import DiseaseDetection from './pages/DiseaseDetection';
import YieldPrediction from './pages/YieldPrediction';
import HealthMap from './pages/HealthMap';
import AIAssistantPage from './pages/AIAssistantPage';
import Reports from './pages/Reports';
import Login from './pages/Login';
import Signup from './pages/Signup';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/field-analysis" element={<FieldAnalysis />} />
            <Route path="/disease-detection" element={<DiseaseDetection />} />
            <Route path="/yield-prediction" element={<YieldPrediction />} />
            <Route path="/health-map" element={<HealthMap />} />
            <Route path="/ai-assistant" element={<AIAssistantPage />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/analysis" element={<Navigate to="/field-analysis" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
