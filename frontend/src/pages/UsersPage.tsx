import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
    Search,
    Plus,
    Pencil,
    Shield,
    Lock,
    Unlock,
    X,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
} from 'lucide-react';

import axios from 'axios';
import '../styles/users.css';

import { useAuth } from '../context/AuthContext';
import { usersService } from '../services/users';
import type { User, Role } from '../types/auth';

type ModalType = 'create' | 'edit' | 'roles';

const emptyForm = {
    name: '',
    email: '',
    phone: '',
    password: '',
    role_ids: [] as number[],
};

function getError(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const errors = error.response?.data?.errors;

        if (errors) {
            return Object.values(errors).flat().join(' ');
        }

        return error.response?.data?.message
            ?? 'Ошибка подключения к серверу';
    }

    return 'Не удалось выполнить операцию';
}

export default function UsersPage() {
    const { user, hasPermission } = useAuth();

    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);

    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');

    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState('');
    const [modalError, setModalError] = useState('');
    const [success, setSuccess] = useState('');

    const [refresh, setRefresh] = useState(0);

    const [modal, setModal] =
        useState<ModalType | null>(null);

    const [selected, setSelected] =
        useState<User | null>(null);

    const [form, setForm] = useState(emptyForm);

    const canManageRoles = hasPermission('roles.manage');

    const canCreate = canManageRoles
        && hasPermission('users.create');

    useEffect(() => {
        let active = true;

        usersService.list(query, page)
            .then((response) => {
                if (!active) return;

                setUsers(response.data);
                setLastPage(response.meta.last_page);
                setTotal(response.meta.total);
                setError('');
            })
            .catch((error) => {
                if (active) {
                    setError(getError(error));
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
    }, [query, page, refresh]);

    useEffect(() => {
        if (!canManageRoles) return;

        let active = true;

        usersService.roles()
            .then((data) => {
                if (active) {
                    setRoles(data);
                }
            })
            .catch((error) => {
                if (active) {
                    setError(getError(error));
                }
            });

        return () => {
            active = false;
        };
    }, [canManageRoles]);

    const reload = () => {
        setLoading(true);
        setRefresh((value) => value + 1);
    };

    const handleSearch = (event: FormEvent) => {
        event.preventDefault();
        setPage(1);
        setQuery(search.trim());
        reload();
    };

    const openModal = (
        type: ModalType,
        item: User | null = null
    ) => {
        setSelected(item);
        setModalError('');

        setForm({
            name: item?.name ?? '',
            email: item?.email ?? '',
            phone: item?.phone ?? '',
            password: '',
            role_ids: item?.roles?.map(
                (role) => role.id
            ) ?? [],
        });

        setModal(type);
    };

    const closeModal = () => {
        if (submitting) return;

        setModal(null);
        setSelected(null);
        setForm(emptyForm);
        setModalError('');
    };

    const toggleRole = (id: number) => {
        setForm((previous) => ({
            ...previous,

            role_ids: previous.role_ids.includes(id)
                ? previous.role_ids.filter(
                    (value) => value !== id
                )
                : [...previous.role_ids, id],
        }));
    };

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        setSubmitting(true);
        setModalError('');
        setSuccess('');

        try {
            if (modal === 'create' || modal === 'roles') {
                if (form.role_ids.length === 0) {
                    setModalError(
                        'Выберите хотя бы одну роль'
                    );
                    return;
                }
            }

            if (modal === 'create') {
                await usersService.create({
                    name: form.name,
                    email: form.email,
                    phone: form.phone || null,
                    password: form.password,
                    role_ids: form.role_ids,
                });

                setPage(1);
                setSuccess('Пользователь успешно создан');
            }

            if (modal === 'edit' && selected) {
                await usersService.update(selected.id, {
                    name: form.name,
                    email: form.email,
                    phone: form.phone || null,
                });

                setSuccess('Данные пользователя обновлены');
            }

            if (modal === 'roles' && selected) {
                await usersService.updateRoles(
                    selected.id,
                    form.role_ids
                );

                setSuccess('Роли успешно обновлены');
            }

            setModal(null);
            setSelected(null);
            setForm(emptyForm);
            reload();

        } catch (error) {
            setModalError(getError(error));
        } finally {
            setSubmitting(false);
        }
    };

    const toggleStatus = async (item: User) => {
        const action = item.is_active
            ? 'заблокировать'
            : 'разблокировать';

        if (!window.confirm(
            `Вы действительно хотите ${action} пользователя ${item.name}?`
        )) {
            return;
        }

        setError('');
        setSuccess('');
        setSubmitting(true);

        try {
            await usersService.updateStatus(
                item.id,
                !item.is_active
            );

            setSuccess('Статус пользователя обновлён');
            reload();

        } catch (error) {
            setError(getError(error));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section>
            <div className="page-heading">
                <h1>Пользователи</h1>
                <p>
                    Управление сотрудниками и правами доступа
                </p>
            </div>

            {error && (
                <div className="alert-error">{error}</div>
            )}

            {success && (
                <div className="alert-success">{success}</div>
            )}

            <div className="admin-panel">

                <div className="users-toolbar">

                    <form
                        className="users-search"
                        onSubmit={handleSearch}
                    >
                        <Search size={19} />

                        <input
                            placeholder="Имя, email или телефон"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                        <button type="submit">
                            Найти
                        </button>
                    </form>

                    <button
                        className="secondary-button"
                        onClick={reload}
                        aria-label="Обновить список"
                    >
                        <RefreshCw size={18} />
                    </button>

                    {canCreate && (
                        <button
                            className="primary-button compact-button"
                            onClick={() => openModal('create')}
                        >
                            <Plus size={19} />
                            Добавить пользователя
                        </button>
                    )}

                </div>

                <p className="muted">
                    Всего пользователей: {total}
                </p>

                <div className="table-scroll">
                    <table className="users-table">
                        <thead>
                            <tr>
                                <th>Пользователь</th>
                                <th>Телефон</th>
                                <th>Роли</th>
                                <th>Статус</th>
                                <th>Действия</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={5}>
                                        Загрузка...
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>
                                        Пользователи не найдены
                                    </td>
                                </tr>
                            ) : users.map((item) => {
                                const protectedAccount =
                                    item.id === user?.id
                                    || item.roles?.some(
                                        (role) =>
                                            role.slug === 'super_admin'
                                    );

                                return (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="table-user">
                                                <div className="user-avatar">
                                                    {item.name.charAt(0).toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>{item.name}</strong>
                                                    <small>{item.email}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>{item.phone || '—'}</td>

                                        <td>
                                            {item.roles?.map((role) => (
                                                <span
                                                    className="role-tag"
                                                    key={role.id}
                                                >
                                                    {role.name}
                                                </span>
                                            ))}
                                        </td>

                                        <td>
                                            <span
                                                className={`account-status ${
                                                    item.is_active
                                                        ? 'account-active'
                                                        : 'account-disabled'
                                                }`}
                                            >
                                                {item.is_active
                                                    ? 'Активен'
                                                    : 'Заблокирован'}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="table-actions">
                                                {canManageRoles && (
                                                    <button
                                                        title="Редактировать"
                                                        onClick={() =>
                                                            openModal('edit', item)
                                                        }
                                                    >
                                                        <Pencil size={17} />
                                                    </button>
                                                )}

                                                {canManageRoles
                                                    && !protectedAccount && (
                                                    <button
                                                        title="Изменить роли"
                                                        onClick={() =>
                                                            openModal('roles', item)
                                                        }
                                                    >
                                                        <Shield size={17} />
                                                    </button>
                                                )}

                                                {hasPermission('users.delete')
                                                    && !protectedAccount && (
                                                    <button
                                                        disabled={submitting}
                                                        title={
                                                            item.is_active
                                                                ? 'Заблокировать'
                                                                : 'Разблокировать'
                                                        }
                                                        onClick={() =>
                                                            toggleStatus(item)
                                                        }
                                                    >
                                                        {item.is_active
                                                            ? <Lock size={17} />
                                                            : <Unlock size={17} />}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="pagination">
                    <span>
                        Страница {page} из {lastPage}
                    </span>

                    <button
                        disabled={page <= 1 || loading}
                        onClick={() => {
                            setLoading(true);
                            setPage((value) => value - 1);
                        }}
                    >
                        <ChevronLeft size={18} />
                    </button>

                    <button
                        disabled={page >= lastPage || loading}
                        onClick={() => {
                            setLoading(true);
                            setPage((value) => value + 1);
                        }}
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            </div>

            {modal && (
                <div className="modal-overlay">
                    <div
                        className="user-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="user-modal-title"
                    >
                        <div className="modal-header">
                            <h2 id="user-modal-title">
                                {modal === 'create'
                                    ? 'Новый пользователь'
                                    : modal === 'edit'
                                        ? 'Редактирование'
                                        : 'Назначение ролей'}
                            </h2>

                            <button
                                className="icon-button"
                                onClick={closeModal}
                                aria-label="Закрыть"
                            >
                                <X size={22} />
                            </button>
                        </div>

                        {modalError && (
                            <div className="alert-error">
                                {modalError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>

                            {modal !== 'roles' && (
                                <>
                                    <label>Имя</label>
                                    <input
                                        value={form.name}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                name: event.target.value,
                                            })
                                        }
                                        required
                                    />

                                    <label>Email</label>
                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                email: event.target.value,
                                            })
                                        }
                                        required
                                    />

                                    <label>Телефон</label>
                                    <input
                                        value={form.phone}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                phone: event.target.value,
                                            })
                                        }
                                    />
                                </>
                            )}

                            {modal === 'create' && (
                                <>
                                    <label>Пароль</label>
                                    <input
                                        type="password"
                                        minLength={12}
                                        maxLength={72}
                                        value={form.password}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                password: event.target.value,
                                            })
                                        }
                                        required
                                    />
                                </>
                            )}

                            {modal !== 'edit' && (
                                <>
                                    <label>Роли пользователя</label>

                                    <div className="roles-list">
                                        {roles.map((role) => (
                                            <label
                                                className="role-option"
                                                key={role.id}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        form.role_ids.includes(role.id)
                                                    }
                                                    onChange={() =>
                                                        toggleRole(role.id)
                                                    }
                                                />

                                                {role.name}
                                            </label>
                                        ))}
                                    </div>
                                </>
                            )}

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    disabled={submitting}
                                    onClick={closeModal}
                                >
                                    Отмена
                                </button>

                                <button
                                    type="submit"
                                    className="primary-button compact-button"
                                    disabled={submitting}
                                >
                                    {submitting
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