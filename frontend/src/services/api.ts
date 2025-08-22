import axios from 'axios';
import { ApiResponse } from '../types/codeAnalysis';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3002';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    
    if (error.response) {
      return Promise.reject({
        status: error.response.status,
        message: error.response.data?.error?.message || 'サーバーエラーが発生しました',
        data: error.response.data
      });
    } else if (error.request) {
      return Promise.reject({
        status: 0,
        message: 'サーバーに接続できません。バックエンドサーバーが起動していることを確認してください。'
      });
    } else {
      return Promise.reject({
        status: 0,
        message: error.message || '不明なエラーが発生しました'
      });
    }
  }
);

export const analysisService = {
  async getStatus(): Promise<ApiResponse> {
    const response = await api.get('/analysis/status');
    return response.data;
  },

  async getAIStatus(): Promise<ApiResponse> {
    const response = await api.get('/analysis/ai/status');
    return response.data;
  },

  async uploadAndAnalyze(
    file: File,
    options?: {
      enableAI?: boolean;
      onProgress?: (progress: number) => void;
    }
  ): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('excelFile', file);

    const url = options?.enableAI 
      ? '/analysis/upload?enableAI=true' 
      : '/analysis/upload';

    const response = await api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && options?.onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          options.onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  async enhanceDescriptions(data: any[]): Promise<ApiResponse> {
    const response = await api.post('/analysis/enhance', { data });
    return response.data;
  },
};

export default api;