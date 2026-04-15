import api from './client';
import axios from 'axios';

export const shareApi = {
  generateShareCard: async (session_id: string) => {
    const res = await api.post('/share/card', { session_id });
    return res.data.data;
  },

  getPublicShareCard: async (token: string) => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
    const res = await axios.get(`${baseUrl}/share/public/${token}`);
    return res.data.data;
  },
};
