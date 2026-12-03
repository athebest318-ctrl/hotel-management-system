import { api, csrfClient } from './api';

import type {
    User,
    LoginData,
    RegisterData,
    ProfileData,
} from '../types/auth';

type UserResponse = User | { data: User };

interface AuthResponse {
    message?: string;
    user: UserResponse;
}

function normalizeUser(response: UserResponse): User {
    const user = 'data' in response
        ? response.data
        : response;

    return {
        ...user,
        roles: user.roles ?? [],
        permissions: user.permissions ?? [],
    };
}

export const authService = {

    async csrf(): Promise<void> {
        await csrfClient.get('/sanctum/csrf-cookie');
    },

    async login(data: LoginData): Promise<User> {
        await this.csrf();

        const response = await api.post<AuthResponse>(
            '/login',
            data
        );

        return normalizeUser(response.data.user);
    },

    async register(data: RegisterData): Promise<User> {
        await this.csrf();

        const response = await api.post<AuthResponse>(
            '/register',
            data
        );

        return normalizeUser(response.data.user);
    },

    async logout(): Promise<void> {
        await this.csrf();
        await api.post('/logout');
    },

    async me(): Promise<User> {
        const response = await api.get<AuthResponse>('/me');

        return normalizeUser(response.data.user);
    },

    async updateProfile(data: ProfileData): Promise<User> {
        await this.csrf();

        const response = await api.patch<AuthResponse>(
            '/profile',
            data
        );

        return normalizeUser(response.data.user);
    },
};