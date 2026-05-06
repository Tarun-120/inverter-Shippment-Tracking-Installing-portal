import axios from 'axios';
import authStorage from './authStorage';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://13.205.113.29/api/v1';

const axiosInstance = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Request Interceptor: Attach auth token
axiosInstance.interceptors.request.use(
    async (config) => {
        try {
            const token = authStorage.getToken();
            if (token) {
                const cleanToken = typeof token === 'string' ? token.replace(/^"|"$/g, '').trim() : token;
                config.headers['Authorization'] = `Bearer ${cleanToken}`;
            }
        } catch (e) {
            console.error('[Auth ERROR] Failed to attach token:', e.message);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor: Handle global errors
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error.response?.data?.message || error.message || 'Something went wrong';

        if (error.response?.data) {
            console.error(`[API Error Details] ${error.config?.url}:`, JSON.stringify(error.response.data, null, 2));
        }
        console.error(`[API Error] ${error.config?.url}: ${message}`);

        return Promise.reject(error);
    }
);

export default axiosInstance;
