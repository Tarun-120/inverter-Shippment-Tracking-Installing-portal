const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

const authStorage = {
    setToken: (token) => {
        try {
            localStorage.setItem(TOKEN_KEY, token);
        } catch (e) {
            console.error('Error saving token:', e);
        }
    },

    getToken: () => {
        try {
            return localStorage.getItem(TOKEN_KEY);
        } catch (e) {
            console.error('Error getting token:', e);
            return null;
        }
    },

    setUser: (userData) => {
        try {
            localStorage.setItem(USER_KEY, JSON.stringify(userData));
        } catch (e) {
            console.error('Error saving user data:', e);
        }
    },

    getUser: () => {
        try {
            const jsonValue = localStorage.getItem(USER_KEY);
            return jsonValue ? JSON.parse(jsonValue) : null;
        } catch (e) {
            console.error('Error getting user data:', e);
            return null;
        }
    },

    removeToken: () => {
        try {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
        } catch (e) {
            console.error('Error removing token:', e);
        }
    },
};

export default authStorage;
