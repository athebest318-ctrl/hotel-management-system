import { api, csrfClient } from './api';
import type { User, Role } from '../types/auth';

export interface UsersResponse {
    data: User[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
}

export interface CreateUserData {
    name: string;
    email: string;
    phone: string | null;
    password: string;
    role_ids: number[];
}

export interface UpdateUserData {
    name: string;
    email: string;
    phone: string | null;
}

export const usersService = {
    async list(
        search = '',
        page = 1
    ): Promise<UsersResponse> {
        const response = await api.get<UsersResponse>(
            '/users',
            {
                params: { search, page },
            }
        );

        return response.data;
    },

    async roles(): Promise<Role[]> {
        const response = await api.get<{ roles: Role[] }>(
            '/roles'
        );

        return response.data.roles;
    },

    async create(data: CreateUserData): Promise<void> {
        await csrfClient.get('/sanctum/csrf-cookie');
        await api.post('/users', data);
    },

    async update(
        id: number,
        data: UpdateUserData
    ): Promise<void> {
        await csrfClient.get('/sanctum/csrf-cookie');
        await api.patch(`/users/${id}`, data);
    },

    async updateRoles(
        id: number,
        roleIds: number[]
    ): Promise<void> {
        await csrfClient.get('/sanctum/csrf-cookie');

        await api.put(`/users/${id}/roles`, {
            role_ids: roleIds,
        });
    },

    async updateStatus(
        id: number,
        isActive: boolean
    ): Promise<void> {
        await csrfClient.get('/sanctum/csrf-cookie');

        await api.patch(`/users/${id}/status`, {
            is_active: isActive,
        });
    },
};