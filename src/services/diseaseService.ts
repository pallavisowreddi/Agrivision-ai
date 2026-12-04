import { api } from './api';
import { DiseasePredictionResult } from '../types';

export const diseaseService = {
  async predictDisease(imageFile: File, cropType: string = 'Maize'): Promise<DiseasePredictionResult> {
    const formData = new FormData();
    formData.append('file', imageFile);
    formData.append('crop_type', cropType);
    const res = await api.post('/disease/predict', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      ...res.data,
      imageUrl: imageFile ? URL.createObjectURL(imageFile) : res.data.imageUrl,
    };
  },
};