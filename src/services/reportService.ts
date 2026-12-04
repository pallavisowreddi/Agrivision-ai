import { FieldReport } from '../types';
import { api } from './api';

export const reportService = {
  async getReport(fieldId: string): Promise<FieldReport> {
    const res = await api.get(`/reports/${fieldId}`);
    return res.data;
  },

  async downloadPdf(fieldId: string): Promise<Blob | null> {
    try {
      const res = await api.get(`/reports/${fieldId}/pdf`, {
        responseType: 'blob',
      });
      return res.data;
    } catch {
      return null;
    }
  },
};
