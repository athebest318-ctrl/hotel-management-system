import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
    Plus,
    Pencil,
    Trash2,
    X,
    Save,
    RefreshCw,
    Layers,
    BedDouble,
} from 'lucide-react';

import axios from 'axios';

import { useAuth } from '../context/AuthContext';

import {
    floorsService,
    roomTypesService,
} from '../services/rooms';

import type {
    Floor,
    RoomType,
} from '../types/rooms';

import '../styles/rooms.css';

interface Props {
    kind: 'floors' | 'room-types';
}

interface DirectoryForm {
    number: string;
    name: string;
    capacity: string;
    price_per_night: string;
    description: string;
}

const emptyForm: DirectoryForm = {
    number: '',
    name: '',
    capacity: '2',
    price_per_night: '',
    description: '',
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

export default function InventoryDirectory({ kind }: Props) {
    const { hasPermission } = useAuth();

    const isFloor = kind === 'floors';

    const canCreate = hasPermission('rooms.create');
    const canUpdate = hasPermission('rooms.update');
    const canDelete = hasPermission('rooms.delete');

    const [items, setItems] = useState<(Floor | RoomType)[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refresh, setRefresh] = useState(0);

    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [success, setSuccess] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [form, setForm] =
        useState<DirectoryForm>({ ...emptyForm });

    useEffect(() => {
        let cancelled = false;

        async function load() {
            setLoading(true);
            setError('');

            try {
                const data = isFloor
                    ? await floorsService.list()
                    : await roomTypesService.list();

                if (!cancelled) {
                    setItems(data);
                }
            } catch (error) {
                if (!cancelled) {
                    setError(getError(error));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => {
            cancelled = true;
        };
    }, [isFloor, refresh]);

    function changeField(
        field: keyof DirectoryForm,
        value: string
    ) {
        setForm(previous => ({
            ...previous,
            [field]: value,
        }));
    }

    function openCreate() {
        setEditingId(null);
        setForm({ ...emptyForm });
        setFormError('');
        setSuccess('');
        setModalOpen(true);
    }

    function openEdit(item: Floor | RoomType) {
        setEditingId(item.id);
        setFormError('');
        setSuccess('');

        if ('number' in item) {
            setForm({
                ...emptyForm,
                number: String(item.number),
                name: item.name ?? '',
            });
        } else {
            setForm({
                ...emptyForm,
                name: item.name,
                capacity: String(item.capacity),
                price_per_night: String(item.price_per_night),
                description: item.description ?? '',
            });
        }

        setModalOpen(true);
    }

    function closeModal() {
        if (saving) return;

        setModalOpen(false);
        setFormError('');
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (editingId === null && !canCreate) return;
        if (editingId !== null && !canUpdate) return;

        setSaving(true);
        setFormError('');

        try {
            if (isFloor) {
                const data = {
                    number: Number(form.number),
                    name: form.name.trim() || null,
                };

                if (editingId === null) {
                    await floorsService.create(data);
                } else {
                    await floorsService.update(editingId, data);
                }
            } else {
                const data = {
                    name: form.name.trim(),
                    capacity: Number(form.capacity),
                    price_per_night: form.price_per_night,
                    description: form.description.trim() || null,
                };

                if (editingId === null) {
                    await roomTypesService.create(data);
                } else {
                    await roomTypesService.update(editingId, data);
                }
            }

            setSuccess(
                editingId === null
                    ? 'Запись успешно создана'
                    : 'Изменения успешно сохранены'
            );

            setModalOpen(false);
            setRefresh(previous => previous + 1);

        } catch (error) {
            setFormError(getError(error));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(item: Floor | RoomType) {
        if (!canDelete || saving) return;

        if (!window.confirm('Удалить выбранную запись?')) {
            return;
        }

        setSaving(true);
        setError('');
        setSuccess('');

        try {
            if (isFloor) {
                await floorsService.remove(item.id);
            } else {
                await roomTypesService.remove(item.id);
            }

            setSuccess('Запись успешно удалена');
            setRefresh(previous => previous + 1);
        } catch (error) {
            setError(getError(error));
        } finally {
            setSaving(false);
        }
    }

    const formatPrice = (price: string) =>
        new Intl.NumberFormat('ru-KZ', {
            style: 'currency',
            currency: 'KZT',
        }).format(Number(price));

    return (
        <section className="inventory-page">

            <div className="inventory-heading">
                <div>
                    <h1>
                        {isFloor
                            ? 'Этажи гостиницы'
                            : 'Категории номеров'}
                    </h1>

                    <p>
                        {isFloor
                            ? 'Управление этажами и номерным фондом'
                            : 'Управление вместимостью и стоимостью номеров'}
                    </p>
                </div>

                <div className="inventory-actions">

                    <button
                        className="inventory-secondary"
                        disabled={loading || saving}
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
                            disabled={saving}
                            onClick={openCreate}
                        >
                            <Plus size={18} />

                            {isFloor
                                ? 'Добавить этаж'
                                : 'Добавить категорию'}
                        </button>
                    )}

                </div>
            </div>

            {error && (
                <div className="inventory-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="inventory-success">
                    {success}
                </div>
            )}

            <div className="inventory-summary">
                <div className="inventory-summary-icon">
                    {isFloor
                        ? <Layers size={26} />
                        : <BedDouble size={26} />}
                </div>

                <div>
                    <span>
                        {isFloor
                            ? 'Всего этажей'
                            : 'Всего категорий'}
                    </span>

                    <strong>
                        {loading ? '—' : items.length}
                    </strong>
                </div>
            </div>

            <div className="inventory-panel">

                {loading ? (
                    <div className="inventory-empty">
                        Загрузка данных...
                    </div>
                ) : (
                    <div className="inventory-table-scroll">
                        <table className="inventory-table">
                            <thead>
                                <tr>
                                    {isFloor ? (
                                        <>
                                            <th>Этаж</th>
                                            <th>Название</th>
                                        </>
                                    ) : (
                                        <>
                                            <th>Категория</th>
                                            <th>Вместимость</th>
                                            <th>Цена за ночь</th>
                                            <th>Описание</th>
                                        </>
                                    )}

                                    <th>Номеров</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>

                            <tbody>

                                {items.map(item => (
                                    <tr key={item.id}>

                                        {'number' in item ? (
                                            <>
                                                <td>
                                                    <span className="inventory-floor-tag">
                                                        {item.number}
                                                    </span>
                                                </td>

                                                <td>
                                                    {item.name || '—'}
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td>
                                                    <strong>{item.name}</strong>
                                                </td>

                                                <td>
                                                    {item.capacity} чел.
                                                </td>

                                                <td>
                                                    {formatPrice(
                                                        item.price_per_night
                                                    )}
                                                </td>

                                                <td>
                                                    {item.description || '—'}
                                                </td>
                                            </>
                                        )}

                                        <td>
                                            {item.rooms_count ?? 0}
                                        </td>

                                        <td>
                                            <div className="inventory-row-actions">

                                                {canUpdate && (
                                                    <button
                                                        className="inventory-icon-button"
                                                        title="Редактировать"
                                                        aria-label="Редактировать"
                                                        disabled={saving}
                                                        onClick={() => openEdit(item)}
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                )}

                                                {canDelete && (
                                                    <button
                                                        className="inventory-icon-button danger"
                                                        title="Удалить"
                                                        aria-label="Удалить"
                                                        disabled={
                                                            saving ||
                                                            (item.rooms_count ?? 0) > 0
                                                        }
                                                        onClick={() =>
                                                            void handleDelete(item)
                                                        }
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                )}

                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {items.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={isFloor ? 4 : 6}
                                            className="inventory-empty"
                                        >
                                            Записи отсутствуют
                                        </td>
                                    </tr>
                                )}

                            </tbody>
                        </table>
                    </div>
                )}

            </div>

            {modalOpen && (
                <div
                    className="inventory-modal-overlay"
                    onClick={closeModal}
                >
                    <div
                        className="inventory-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="inventory-modal-title"
                        onClick={event => event.stopPropagation()}
                    >

                        <div className="inventory-modal-header">
                            <h2 id="inventory-modal-title">
                                {editingId === null
                                    ? isFloor
                                        ? 'Добавление этажа'
                                        : 'Добавление категории'
                                    : 'Редактирование'}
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

                            {isFloor && (
                                <label>
                                    Номер этажа

                                    <input
                                        type="number"
                                        min="-32768"
                                        max="32767"
                                        step="1"
                                        required
                                        value={form.number}
                                        onChange={event =>
                                            changeField(
                                                'number',
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>
                            )}

                            <label>
                                Название

                                <input
                                    value={form.name}
                                    required={!isFloor}
                                    maxLength={100}
                                    onChange={event =>
                                        changeField(
                                            'name',
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            {!isFloor && (
                                <>
                                    <label>
                                        Вместимость

                                        <input
                                            type="number"
                                            min="1"
                                            max="65535"
                                            step="1"
                                            required
                                            value={form.capacity}
                                            onChange={event =>
                                                changeField(
                                                    'capacity',
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>

                                    <label>
                                        Стоимость за ночь, ₸

                                        <input
                                            type="number"
                                            min="0"
                                            max="99999999.99"
                                            step="0.01"
                                            required
                                            value={form.price_per_night}
                                            onChange={event =>
                                                changeField(
                                                    'price_per_night',
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>

                                    <label>
                                        Описание

                                        <textarea
                                            rows={3}
                                            value={form.description}
                                            onChange={event =>
                                                changeField(
                                                    'description',
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>
                                </>
                            )}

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