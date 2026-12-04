export interface Floor {
    id: number;
    number: number;
    name: string | null;
    rooms_count?: number;
    created_at: string;
    updated_at: string;
}

export interface RoomType {
    id: number;
    name: string;
    capacity: number;
    price_per_night: string;
    description: string | null;
    rooms_count?: number;
    created_at: string;
    updated_at: string;
}

export type RoomStatus =
    | 'available'
    | 'occupied'
    | 'cleaning'
    | 'maintenance'
    | 'out_of_service';

export interface Room {
    id: number;
    floor_id: number;
    room_type_id: number;
    number: string;
    status: RoomStatus;
    notes: string | null;
    floor: Floor;
    room_type: RoomType;
    created_at: string;
    updated_at: string;
}

export interface FloorData {
    number: number;
    name: string | null;
}

export interface RoomTypeData {
    name: string;
    capacity: number;
    price_per_night: string;
    description: string | null;
}

export interface RoomData {
    floor_id: number;
    room_type_id: number;
    number: string;
    status: RoomStatus;
    notes: string | null;
}

export interface RoomFilters {
    search?: string;
    floor_id?: number;
    room_type_id?: number;
    status?: RoomStatus;
}

export const ROOM_STATUSES: Record<RoomStatus, string> = {
    available: 'Свободен',
    occupied: 'Занят',
    cleaning: 'На уборке',
    maintenance: 'На ремонте',
    out_of_service: 'Выведен из эксплуатации',
};