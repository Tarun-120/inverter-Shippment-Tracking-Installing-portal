'use client';
import { useEffect, useState } from 'react';
import authStorage from '../services/authStorage';

export default function useAuth() {
    const [user, setUser] = useState(null);
    const [roles, setRoles] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAuthData();
    }, []);

    const loadAuthData = () => {
        try {
            const userData = authStorage.getUser();
            if (userData) {
                setUser(userData);
                setRoles(userData.roles || []);
                setPermissions(userData.permissions || []);
            }
        } catch (error) {
            console.error('Failed to load auth data:', error);
        } finally {
            setLoading(false);
        }
    };

    const hasRole = (role) => {
        if (!roles) return false;
        const normalizedRole = role.toUpperCase();
        if (normalizedRole === 'SITE_ENGINEER' || normalizedRole === 'ENGINEER') {
            return roles.some(r => r.toUpperCase() === 'SITE_ENGINEER' || r.toUpperCase() === 'ENGINEER');
        }
        return roles.some(r => r.toUpperCase() === normalizedRole);
    };

    const hasPermission = (permission) => {
        if (!roles || !permissions) return false;
        if (roles.includes('SUPER_ADMIN')) return true;
        return permissions.includes(permission);
    };

    const logout = () => {
        authStorage.removeToken();
        setUser(null);
        setRoles([]);
        setPermissions([]);
    };

    return {
        user,
        roles,
        permissions,
        loading,
        hasRole,
        hasPermission,
        logout,
        refreshAuth: loadAuthData,
    };
}
