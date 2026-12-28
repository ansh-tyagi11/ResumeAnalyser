import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { API_URL } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    const checkAuth = useCallback(async () => {
        try {
            const response = await fetch(`${API_URL}/api/auth/me`, {
                credentials: "include",
            });
            const data = await response.json();
            const user = { ...data.user };
            setUser(user);
            if (response.ok) {
                setIsAuthenticated(true);
            }
        } catch {
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    return (
        <AuthContext.Provider value={{ isAuthenticated, user, setUser, setIsAuthenticated, loading, checkAuth }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => useContext(AuthContext);
