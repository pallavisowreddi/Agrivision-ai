import { api } from './api';
import { AssistantMessage } from '../types';

export const assistantService = {
  async sendMessage(message: string, fieldId?: string): Promise<AssistantMessage> {
    const res = await api.post('/assistant/chat', {
      message,
      field_id: fieldId,
    });
    return {
      id: `msg-${Date.now()}`,
      sender: 'assistant',
      text: res.data.reply,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fieldId,
    };
  },
};