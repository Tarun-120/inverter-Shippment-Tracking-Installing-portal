import axiosInstance from './axiosInstance';

const apiService = {
    get: async (url, params = {}) => {
        try {
            const response = await axiosInstance.get(url, { params });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    post: async (url, data = {}, headers = {}) => {
        try {
            const response = await axiosInstance.post(url, data, { headers });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    put: async (url, data = {}, headers = {}) => {
        try {
            const response = await axiosInstance.put(url, data, { headers });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    patch: async (url, data = {}, headers = {}) => {
        try {
            const response = await axiosInstance.patch(url, data, { headers });
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    delete: async (url) => {
        try {
            const response = await axiosInstance.delete(url);
            return response.data;
        } catch (error) {
            throw error;
        }
    },
};

export default apiService;
