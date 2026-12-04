import { api, isDemoMode } from './api';
import { YieldPredictionInput, YieldPredictionResult } from '../types';

export const yieldService = {
  async predictYield(input: YieldPredictionInput): Promise<YieldPredictionResult> {

    try {
      const res = await api.post('/yield/predict', input);
      return res.data;
    } catch (err: any) {
      const backendMessage = err?.response?.data?.message || err?.response?.data?.details || err?.message || 'Yield model unavailable.';
      const friendly = err?.response?.data?.code === 'MODEL_NOT_READY'
        ? `Yield model is currently unavailable. Model: ${err?.response?.data?.model_name || 'yield_model_v1'} | Status: ${err?.response?.data?.code || 'NOT READY'} | Action: ${err?.response?.data?.next_action || 'Train or load the model before requesting predictions.'}`
        : backendMessage;
      throw new Error(friendly);
    }
  },
};
