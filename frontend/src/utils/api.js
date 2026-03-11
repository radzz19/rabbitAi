import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '';
// API key is an internal config — never shown to or entered by the user
const API_KEY = import.meta.env.VITE_API_KEY || '';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120000,
});

/**
 * Upload file and trigger AI summary + email delivery.
 * API key is injected automatically from environment — invisible to the user.
 * @param {File} file
 * @param {string} email
 * @param {Function} onProgress - (percent: number) => void
 */
export const uploadAndGenerate = async (file, email, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('email', email);

  const headers = {};
  if (API_KEY) headers['X-API-Key'] = API_KEY;

  const response = await api.post('/api/upload', formData, {
    headers,
    onUploadProgress: (e) => {
      if (e.total && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    },
  });

  return response.data;
};
