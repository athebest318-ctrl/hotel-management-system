import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import '../styles/rooms.css';
import '../styles/room-inventory.css';

import {
    BedDouble,
    Plus,
    Pencil,
    Trash2,
    Search,
    RefreshCw,
    Users,
    Layers,
    X,
    Save,
} from 'lucide-react';

import axios from 'axios';

import { useAuth } from '../context/AuthContext';

import {
    floorsService,
    roomTypesService,
    roomsService,
} from '../services/rooms';

import {
    ROOM_STATUSES,
} from '../types/rooms';

import type {
    Floor,
    RoomType,
    Room,
    RoomData,
    RoomStatus,
    RoomFilters,
} from '../types/rooms';


interface RoomForm {
    number: string;
    floor_id: string;
    room_type_id: string;
    status: RoomStatus;
    notes: string;
}

const emptyForm: RoomForm = {
    number: '',
    floor_id: '',
    room_type_id: '',
    status: 'available',
    notes: '',
};

function getError(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const errors = error.response?.data?.errors;

        if (errors) {
            return Object.values(errors).flat().join(' ');
        }

        return error.response?.data?.message
            ?? 'Не удалось выполнить операцию';
    }

    return 'Произошла неизвестная ошибка';
}

function formatPrice(price: string): string {
    return new Intl.NumberFormat('ru-KZ', {
        style: 'currency',
        currency: 'KZT',
    }).format(Number(price));
}

export default function RoomsPage() {
    const { hasPermission } = useAuth();

    const canCreate = hasPermission('rooms.create');
    const canUpdate = hasPermission('rooms.update');
    const canDelete = hasPermission('rooms.delete');

    const [rooms, setRooms] = useState<Room[]>([]);
    const [floors, setFloors] = useState<Floor[]>([]);
    const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);

    const [loading, setLoading] = useState(true);
    const [directoriesLoading, setDirectoriesLoading] =
        useState(true);

    const [saving, setSaving] = useState(false);
    const [refresh, setRefresh] = useState(0);

    const [error, setError] = useState('');
    const [directoryError, setDirectoryError] = useState('');
    const [success, setSuccess] = useState('');
    const [formError, setFormError] = useState('');

    const [search, setSearch] = useState('');
    const [floorFilter, setFloorFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');

    const [statusFilter, setStatusFilter] =
        useState<RoomStatus | ''>('');

    const [filters, setFilters] =
        useState<RoomFilters>({});

    const [modalOpen, setModalOpen] = useState(false);

    const [editingId, setEditingId] =
        useState<number | null>(null);

    const [form, setForm] =
        useState<RoomForm>({ ...emptyForm });

    // Загружаем справочники отдельно.
    // При изменении фильтров они не загружаются повторно.
    useEffect(() => {
        let cancelled = false;

        async function loadDirectories() {
            setDirectoriesLoading(true);
            setDirectoryError('');

            try {
                const [floorsData, typesData] =
                    await Promise.all([
                        floorsService.list(),
                        roomTypesService.list(),
                    ]);

                if (!cancelled) {
                    setFloors(floorsData);
                    setRoomTypes(typesData);
                }
            } catch (error) {
                if (!cancelled) {
                    setDirectoryError(getError(error));
                }
            } finally {
                if (!cancelled) {
                    setDirectoriesLoading(false);
                }
            }
        }

        void loadDirectories();

        return () => {
            cancelled = true;
        };
    }, [refresh]);

    // Загружаем номера с учётом применённых фильтров.
    useEffect(() => {
        let cancelled = false;

        async function loadRooms() {
            setLoading(true);
            setError('');

            try {
                const data =
                    await roomsService.list(filters);

                if (!cancelled) {
                    setRooms(data);
                }
            } catch (error) {
                if (!cancelled) {
                    setRooms([]);
                    setError(getError(error));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadRooms();

        return () => {
            cancelled = true;
        };
    }, [filters, refresh]);

    function applyFilters(event: FormEvent) {
        event.preventDefault();

        setFilters({
            search: search.trim() || undefined,

            floor_id: floorFilter
                ? Number(floorFilter)
                : undefined,

            room_type_id: typeFilter
                ? Number(typeFilter)
                : undefined,

            status: statusFilter || undefined,
        });
    }

    function resetFilters() {
        setSearch('');
        setFloorFilter('');
        setTypeFilter('');
        setStatusFilter('');
        setFilters({});
    }

    function openCreate() {
        setEditingId(null);
        setSuccess('');
        setFormError('');

        setForm({
            ...emptyForm,
            floor_id: String(floors[0]?.id ?? ''),
            room_type_id: String(roomTypes[0]?.id ?? ''),
        });

        setModalOpen(true);
    }

    function openEdit(room: Room) {
        setEditingId(room.id);
        setSuccess('');
        setFormError('');

        setForm({
            number: room.number,
            floor_id: String(room.floor_id),
            room_type_id: String(room.room_type_id),
            status: room.status,
            notes: room.notes ?? '',
        });

        setModalOpen(true);
    }

    function closeModal() {
        if (saving) return;

        setModalOpen(false);
        setFormError('');
    }

    function changeField<K extends keyof RoomForm>(
        field: K,
        value: RoomForm[K]
    ) {
        setForm(previous => ({
            ...previous,
            [field]: value,
        }));
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (editingId === null && !canCreate) return;
        if (editingId !== null && !canUpdate) return;
        if (saving) return;

        setSaving(true);
        setFormError('');

        const data: RoomData = {
            number: form.number.trim(),
            floor_id: Number(form.floor_id),
            room_type_id: Number(form.room_type_id),
            status: form.status,
            notes: form.notes.trim() || null,
        };

        try {
            if (editingId === null) {
                await roomsService.create(data);

                setSuccess('Номер успешно создан');
            } else {
                await roomsService.update(editingId, data);

                setSuccess('Изменения успешно сохранены');
            }

            setModalOpen(false);

            // Обновляем только список номеров.
            setFilters(previous => ({ ...previous }));

        } catch (error) {
            setFormError(getError(error));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(room: Room) {
        if (!canDelete || saving) return;

        if (room.status === 'occupied') return;

        if (!window.confirm(
            `Удалить номер ${room.number}?`
        )) {
            return;
        }

        setSaving(true);
        setError('');
        setSuccess('');

        try {
            await roomsService.remove(room.id);

            setSuccess('Номер успешно удалён');

            setFilters(previous => ({ ...previous }));

        } catch (error) {
            setError(getError(error));
        } finally {
            setSaving(false);
        }
    }

    const directoriesReady =
        !directoriesLoading &&
        !directoryError &&
        floors.length > 0 &&
        roomTypes.length > 0;

    return (
        <section className="inventory-page">

            <div className="inventory-heading">

                <div>
                    <h1>Номерной фонд</h1>
                    <p>Управление номерами гостиницы</p>
                </div>

                <div className="inventory-actions">

                    <button
                        className="inventory-secondary"
                        disabled={loading || directoriesLoading || saving}
                        onClick={() =>
                            setRefresh(previous => previous + 1)
                        }
                    >
                        <RefreshCw size={17} />
                        Обновить
                    </button>

                    {canCreate && (
                        <button
                            className="inventory-primary"
                            disabled={saving || !directoriesReady}
                            onClick={openCreate}
                        >
                            <Plus size={18} />
                            Добавить номер
                        </button>
                    )}

                </div>
            </div>

            {error && (
                <div className="inventory-error">
                    {error}
                </div>
            )}

            {directoryError && (
                <div className="inventory-error">
                    {directoryError}
                </div>
            )}

            {success && (
                <div className="inventory-success">
                    {success}
                </div>
            )}

            {!directoriesLoading &&
                !directoryError &&
                (floors.length === 0 || roomTypes.length === 0) && (
                    <div className="inventory-error">
                        Для создания номеров сначала добавьте
                        этажи и категории.
                    </div>
                )}

            <div className="inventory-panel room-filters-panel">

                <form
                    className="room-filters"
                    onSubmit={applyFilters}
                >

                    <div className="room-search">
                        <Search size={19} />

                        <input
                            placeholder="Поиск по номеру"
                            aria-label="Поиск по номеру"
                            maxLength={10}
                            value={search}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        aria-label="Этаж"
                        value={floorFilter}
                        disabled={directoriesLoading}
                        onChange={event =>
                            setFloorFilter(event.target.value)
                        }
                    >
                        <option value="">Все этажи</option>

                        {floors.map(floor => (
                            <option
                                key={floor.id}
                                value={floor.id}
                            >
                                {floor.name || `Этаж ${floor.number}`}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Категория"
                        value={typeFilter}
                        disabled={directoriesLoading}
                        onChange={event =>
                            setTypeFilter(event.target.value)
                        }
                    >
                        <option value="">
                            Все категории
                        </option>

                        {roomTypes.map(type => (
                            <option
                                key={type.id}
                                value={type.id}
                            >
                                {type.name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Статус"
                        value={statusFilter}
                        onChange={event =>
                            setStatusFilter(
                                event.target.value as RoomStatus | ''
                            )
                        }
                    >
                        <option value="">
                            Все статусы
                        </option>

                        {Object.entries(ROOM_STATUSES).map(
                            ([value, label]) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {label}
                                </option>
                            )
                        )}
                    </select>

                    <button
                        type="submit"
                        className="inventory-primary"
                        disabled={loading || saving}
                    >
                        Найти
                    </button>

                    <button
                        type="button"
                        className="inventory-secondary"
                        onClick={resetFilters}
                        disabled={loading || saving}
                    >
                        Сбросить
                    </button>

                </form>
            </div>

            <div className="rooms-count">
                Найдено номеров: {loading ? '—' : rooms.length}
            </div>

            {loading ? (
                <div className="inventory-panel inventory-empty">
                    Загрузка номерного фонда...
                </div>
            ) : error ? (
                <div className="inventory-panel inventory-empty">
                    Не удалось загрузить номера
                </div>
            ) : rooms.length === 0 ? (
                <div className="inventory-panel inventory-empty">
                    Номера не найдены
                </div>
            ) : (
                <div className="rooms-grid">

                    {rooms.map(room => (
                        <article
                            className="room-card"
                            key={room.id}
                        >

                            <div className="room-card-header">

                                <div className="room-card-icon">
                                    <BedDouble size={25} />
                                </div>

                                <strong>
                                    № {room.number}
                                </strong>

                            </div>

                            <span
                                className={`room-status status-${room.status}`}
                            >
                                {ROOM_STATUSES[room.status]}
                            </span>

                            <div className="room-card-category">
                                {room.room_type.name}
                            </div>

                            <div className="room-card-details">

                                <span>
                                    <Layers size={16} />

                                    {room.floor.name ||
                                        `Этаж ${room.floor.number}`}
                                </span>

                                <span>
                                    <Users size={16} />

                                    {room.room_type.capacity} чел.
                                </span>

                            </div>

                            <div className="room-card-price">

                                <strong>
                                    {formatPrice(
                                        room.room_type.price_per_night
                                    )}
                                </strong>

                                <small>За ночь</small>

                            </div>

                            {room.notes && (
                                <div className="room-card-notes">
                                    {room.notes}
                                </div>
                            )}

                            <div className="room-card-footer">

                                {canUpdate && (
                                    <button
                                        className="inventory-icon-button"
                                        title="Редактировать номер"
                                        aria-label="Редактировать номер"
                                        disabled={
                                            saving || !directoriesReady
                                        }
                                        onClick={() =>
                                            openEdit(room)
                                        }
                                    >
                                        <Pencil size={17} />
                                    </button>
                                )}

                                {canDelete && (
                                    <button
                                        className="inventory-icon-button danger"
                                        title={
                                            room.status === 'occupied'
                                                ? 'Нельзя удалить занятый номер'
                                                : 'Удалить номер'
                                        }
                                        aria-label="Удалить номер"
                                        disabled={
                                            saving ||
                                            room.status === 'occupied'
                                        }
                                        onClick={() =>
                                            void handleDelete(room)
                                        }
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                )}

                            </div>

                        </article>
                    ))}

                </div>
            )}

            {modalOpen && (
                <div
                    className="inventory-modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="inventory-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="room-modal-title"
                        onClick={event => event.stopPropagation()}
                    >

                        <div className="inventory-modal-header">

                            <h2 id="room-modal-title">
                                {editingId === null
                                    ? 'Добавление номера'
                                    : 'Редактирование номера'}
                            </h2>

                            <button
                                className="inventory-icon-button"
                                aria-label="Закрыть"
                                disabled={saving}
                                onClick={closeModal}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {formError && (
                            <div className="inventory-error">
                                {formError}
                            </div>
                        )}

                        <form
                            className="inventory-form"
                            onSubmit={handleSubmit}
                        >

                            <label>
                                Номер комнаты

                                <input
                                    required
                                    maxLength={10}
                                    placeholder="Например, 401"
                                    value={form.number}
                                    onChange={event =>
                                        changeField(
                                            'number',
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            <label>
                                Этаж

                                <select
                                    required
                                    value={form.floor_id}
                                    onChange={event =>
                                        changeField(
                                            'floor_id',
                                            event.target.value
                                        )
                                    }
                                >
                                    <option value="">
                                        Выберите этаж
                                    </option>

                                    {floors.map(floor => (
                                        <option
                                            key={floor.id}
                                            value={floor.id}
                                        >
                                            {floor.name ||
                                                `Этаж ${floor.number}`}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                Категория номера

                                <select
                                    required
                                    value={form.room_type_id}
                                    onChange={event =>
                                        changeField(
                                            'room_type_id',
                                            event.target.value
                                        )
                                    }
                                >
                                    <option value="">
                                        Выберите категорию
                                    </option>

                                    {roomTypes.map(type => (
                                        <option
                                            key={type.id}
                                            value={type.id}
                                        >
                                            {type.name} — {
                                                formatPrice(
                                                    type.price_per_night
                                                )
                                            }
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                Статус

                                <select
                                    required
                                    value={form.status}
                                    onChange={event =>
                                        changeField(
                                            'status',
                                            event.target.value as RoomStatus
                                        )
                                    }
                                >
                                    {Object.entries(
                                        ROOM_STATUSES
                                    ).map(([value, label]) => (
                                        <option
                                            key={value}
                                            value={value}
                                        >
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label>
                                Служебные заметки

                                <textarea
                                    rows={3}
                                    placeholder="Дополнительная информация"
                                    value={form.notes}
                                    onChange={event =>
                                        changeField(
                                            'notes',
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            <div className="inventory-modal-actions">

                                <button
                                    type="button"
                                    className="inventory-secondary"
                                    disabled={saving}
                                    onClick={closeModal}
                                >
                                    Отмена
                                </button>

                                <button
                                    type="submit"
                                    className="inventory-primary"
                                    disabled={saving}
                                >
                                    <Save size={17} />

                                    {saving
                                        ? 'Сохранение...'
                                        : 'Сохранить'}
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

        </section>
    );
}