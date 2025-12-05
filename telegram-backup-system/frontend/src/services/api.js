import axios from 'axios';
import { supabase } from '../config/supabase';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

// Створюємо екземпляр axios з базовими налаштуваннями
const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 300000, // 5 хвилин для великих файлів
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor для додавання токена авторизації
api.interceptors.request.use(async (config) => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.access_token) {
        config.headers.Authorization = `Bearer ${session.access_token}`;
    }
    
    return config;
});

// Interceptor для обробки помилок
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            // Якщо токен недійсний, перенаправляємо на сторінку входу
            await supabase.auth.signOut();
            window.location.href = '/login';
        }
        
        return Promise.reject(error);
    }
);

export const fileApi = {
    // Завантаження файлу
    uploadFile: async (fileData, progressCallback) => {
        const formData = new FormData();
        formData.append('file', fileData.encryptedData, fileData.filename);
        formData.append('originalFilename', fileData.originalFilename);
        formData.append('mimeType', fileData.mimeType);
        formData.append('originalSize', fileData.originalSize);
        formData.append('encryptedSize', fileData.encryptedSize);
        formData.append('salt', fileData.salt);
        formData.append('checksum', fileData.checksum);

        const response = await api.post('/api/files/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (progressCallback) {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    progressCallback(percentCompleted);
                }
            },
        });

        return response.data;
    },

    // Отримання списку файлів
    getFiles: async (page = 1, limit = 20, search = '') => {
        const response = await api.get('/api/files', {
            params: { page, limit, search }
        });
        return response.data;
    },

    // Завантаження файлу
    downloadFile: async (fileId, password, progressCallback) => {
        const response = await api.get(`/api/files/${fileId}/download`, {
            params: { password },
            responseType: 'blob',
            onDownloadProgress: (progressEvent) => {
                if (progressCallback) {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    progressCallback(percentCompleted);
                }
            },
        });

        return response.data;
    },

    // Отримання інформації про файл
    getFileInfo: async (fileId) => {
        const response = await api.get(`/api/files/${fileId}`);
        return response.data;
    },

    // Перейменування файлу
    renameFile: async (fileId, newName) => {
        const response = await api.patch(`/api/files/${fileId}`, {
            filename: newName
        });
        return response.data;
    },

    // Видалення файлу (м'яке)
    deleteFile: async (fileId) => {
        const response = await api.delete(`/api/files/${fileId}`);
        return response.data;
    },

    // Відновлення файлу
    restoreFile: async (fileId) => {
        const response = await api.post(`/api/files/${fileId}/restore`);
        return response.data;
    },

    // Пошук файлів
    searchFiles: async (query, limit = 50) => {
        const response = await api.get('/api/files/search', {
            params: { q: query, limit }
        });
        return response.data;
    },

    // Статистика користувача
    getStorageStats: async () => {
        const response = await api.get('/api/files/stats');
        return response.data;
    }
};

export const authApi = {
    // Реєстрація
    register: async (email, password) => {
        const response = await api.post('/api/auth/register', {
            email,
            password
        });
        return response.data;
    },

    // Логін
    login: async (email, password) => {
        const response = await api.post('/api/auth/login', {
            email,
            password
        });
        return response.data;
    },

    // Профіль користувача
    getProfile: async () => {
        const response = await api.get('/api/auth/profile');
        return response.data;
    }
};

export default api;