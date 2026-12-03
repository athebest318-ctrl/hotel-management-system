/* eslint-disable react-refresh/only-export-components */

import {
    createContext,
    useContext,
    useEffect,
    useState,
} from 'react';

import type { ReactNode } from 'react';

import { authService } from '../services/auth';

import type {
    User,
    LoginData,
    RegisterData,
    ProfileData,
} from '../types/auth';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    authenticated: boolean;

    login: (data: LoginData) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;

    updateProfile: (data: ProfileData) => Promise<void>;

    hasRole: (role: string) => boolean;
    hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(
    undefined
);

export function AuthProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        authService.me()
            .then((currentUser) => {
                if (active) {
                    setUser(currentUser);
                }
            })
            .catch(() => {
                if (active) {
                    setUser(null);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const login = async (data: LoginData) => {
        const currentUser = await authService.login(data);
        setUser(currentUser);
    };

    const register = async (data: RegisterData) => {
        const currentUser = await authService.register(data);
        setUser(currentUser);
    };

    const logout = async () => {
        await authService.logout();
        setUser(null);
    };

    const updateProfile = async (data: ProfileData) => {
        const currentUser =
            await authService.updateProfile(data);

        setUser(currentUser);
    };

    const hasRole = (role: string): boolean => {
        return user?.roles.some(
            (item) => item.slug === role
        ) ?? false;
    };

    const hasPermission = (permission: string): boolean => {
        if (!user || !user.is_active) {
            return false;
        }

        return hasRole('super_admin')
            || user.permissions.includes(permission);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                authenticated: !!user,
                login,
                register,
                logout,
                updateProfile,
                hasRole,
                hasPermission,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            'useAuth must be used inside AuthProvider'
        );
    }

    return context;
}