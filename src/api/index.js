// api.js
import axios from 'axios';
import useAuthStore from '../store/authStore';

// Membuat instance Axios dengan baseURL untuk API
const api = axios.create({
  baseURL: 'http://127.0.0.1:5000/api', // Tambahkan /api
});

// Menambahkan interceptor permintaan untuk menyisipkan token JWT secara otomatis
api.interceptors.request.use(
  (config) => {
    // Mengambil token dari Zustand store
    const token = useAuthStore.getState().token;
    if (token) {
      // Perbaiki: tambahkan spasi setelah Bearer
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;