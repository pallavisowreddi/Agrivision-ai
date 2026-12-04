import { api } from './api';
import { Field, FieldAnalysisResult, HealthZone, NearbyFieldResponse } from '../types';

export const fieldService = {
  async getFields(): Promise<Field[]> {
    try {
      const res = await api.get('/fields');
      return res.data;
    } catch {
      return [];
    }
  },

  async getFieldById(id: string): Promise<Field | undefined> {
    const fields = await this.getFields();
    return fields.find((field) => field.id === id);
  },

  async uploadDroneImage(file: File, fieldId?: string): Promise<{ uploadId: string; previewUrl?: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (fieldId) formData.append('field_id', fieldId);
    const res = await api.post('/field/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async analyzeFieldImage(fieldId: string | undefined, imageFile: File): Promise<FieldAnalysisResult> {
    const formData = new FormData();
    formData.append('file', imageFile);
    if (fieldId) formData.append('field_id', fieldId);
    const res = await api.post('/field/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      ...res.data,
      imageUrl: imageFile ? URL.createObjectURL(imageFile) : res.data.imageUrl,
    };
  },

  async getHealthZones(fieldId: string): Promise<HealthZone[]> {
    try {
      const res = await api.get(`/fields/${fieldId}/health-map`);
      return res.data;
    } catch {
      return [];
    }
  },

  async getNearbyFields(latitude: number, longitude: number, radiusKm = 10): Promise<NearbyFieldResponse> {
    const res = await api.get('/fields/nearby', { params: { latitude, longitude, radius_km: radiusKm } });
    return res.data;
  },

  async getLatestAnalysis(fieldId: string): Promise<FieldAnalysisResult | null> {
    try {
      const res = await api.get(`/field/${fieldId}/analysis/latest`);
      return res.data;
    } catch {
      return null;
    }
  },
};