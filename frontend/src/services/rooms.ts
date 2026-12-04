import { api, csrfClient } from './api';

import type {
    Floor,
    FloorData,
    RoomType,
    RoomTypeData,
    Room,
    RoomData,
    RoomFilters,
} from '../types/rooms';

interface ApiResponse<T> {
    data: T;
    message?: string;
}

async function csrf() {
    await csrfClient.get('/sanctum/csrf-cookie');
}

export const floorsService = {
    async list(): Promise<Floor[]> {
        const response = await api.get<ApiResponse<Floor[]>>(
            '/floors'
        );

        return response.data.data;
    },

    async create(data: FloorData): Promise<Floor> {
        await csrf();

        const response = await api.post<ApiResponse<Floor>>(
            '/floors',
            data
        );

        return response.data.data;
    },

    async update(id: number, data: FloorData): Promise<Floor> {
        await csrf();

        const response = await api.patch<ApiResponse<Floor>>(
            `/floors/${id}`,
            data
        );

        return response.data.data;
    },

    async remove(id: number): Promise<void> {
        await csrf();

        await api.delete(`/floors/${id}`);
    },
};

export const roomTypesService = {
    async list(): Promise<RoomType[]> {
        const response = await api.get<ApiResponse<RoomType[]>>(
            '/room-types'
        );

        return response.data.data;
    },

    async create(data: RoomTypeData): Promise<RoomType> {
        await csrf();

        const response = await api.post<ApiResponse<RoomType>>(
            '/room-types',
            data
        );

        return response.data.data;
    },

    async update(
        id: number,
        data: RoomTypeData
    ): Promise<RoomType> {
        await csrf();

        const response = await api.patch<ApiResponse<RoomType>>(
            `/room-types/${id}`,
            data
        );

        return response.data.data;
    },

    async remove(id: number): Promise<void> {
        await csrf();

        await api.delete(`/room-types/${id}`);
    },
};

export const roomsService = {
    async list(filters: RoomFilters = {}): Promise<Room[]> {
        const response = await api.get<ApiResponse<Room[]>>(
            '/rooms',
            {
                params: filters,
            }
        );

        return response.data.data;
    },

    async create(data: RoomData): Promise<Room> {
        await csrf();

        const response = await api.post<ApiResponse<Room>>(
            '/rooms',
            data
        );

        return response.data.data;
    },

    async update(id: number, data: RoomData): Promise<Room> {
        await csrf();

        const response = await api.patch<ApiResponse<Room>>(
            `/rooms/${id}`,
            data
        );

        return response.data.data;
    },

    async remove(id: number): Promise<void> {
        await csrf();

        await api.delete(`/rooms/${id}`);
    },
};