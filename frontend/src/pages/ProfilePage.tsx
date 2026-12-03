import { useState } from 'react';
import type { FormEvent } from 'react';
import { UserCircle, Save, ShieldCheck } from 'lucide-react';
import axios from 'axios';

import { useAuth } from '../context/AuthContext';
import '../styles/profile.css';

export default function ProfilePage() {
    const { user, updateProfile } = useAuth();

    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [phone, setPhone] = useState(user?.phone ?? '');

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        setSubmitting(true);
        setError('');
        setSuccess('');

        try {
            await updateProfile({
                name,
                email,
                phone: phone.trim() || null,
            });

            setSuccess('Профиль успешно обновлён');

        } catch (error) {
            if (axios.isAxiosError(error)) {
                const errors = error.response?.data?.errors;

                setError(
                    errors
                        ? Object.values(errors).flat().join(' ')
                        : error.response?.data?.message
                            ?? 'Не удалось сохранить профиль'
                );
            } else {
                setError('Не удалось сохранить профиль');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section>
            <div className="page-heading">
                <h1>Мой профиль</h1>
                <p>Управление личными данными</p>
            </div>

            <div className="profile-grid">

                <div className="admin-panel">

                    <h2>
                        <UserCircle size={23} />
                        Личные данные
                    </h2>

                    {error && (
                        <div className="alert-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="alert-success">
                            {success}
                        </div>
                    )}

                    <form
                        className="profile-form"
                        onSubmit={handleSubmit}
                    >
                        <label htmlFor="profile-name">Имя</label>

                        <input
                            id="profile-name"
                            value={name}
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                            maxLength={255}
                            required
                        />

                        <label htmlFor="profile-email">Email</label>

                        <input
                            id="profile-email"
                            type="email"
                            value={email}
                            onChange={(event) =>
                                setEmail(event.target.value)
                            }
                            maxLength={255}
                            required
                        />

                        <label htmlFor="profile-phone">Телефон</label>

                        <input
                            id="profile-phone"
                            type="tel"
                            placeholder="+7"
                            value={phone}
                            onChange={(event) =>
                                setPhone(event.target.value)
                            }
                            maxLength={30}
                        />

                        <button
                            type="submit"
                            className="primary-button compact-button"
                            disabled={submitting}
                        >
                            <Save size={18} />

                            {submitting
                                ? 'Сохранение...'
                                : 'Сохранить изменения'}
                        </button>

                    </form>

                </div>

                <div className="admin-panel">

                    <h2>
                        <ShieldCheck size={23} />
                        Учётная запись
                    </h2>

                    <div className="profile-avatar-large">
                        {user?.name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="profile-identity">
                        <h3>{user?.name}</h3>
                        <p>{user?.email}</p>
                    </div>

                    <div className="detail-row">
                        <span>Статус</span>

                        <strong>
                            {user?.is_active
                                ? 'Активен'
                                : 'Заблокирован'}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Роли</span>

                        <strong>
                            {user?.roles?.map(
                                (role) => role.name
                            ).join(', ')}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Разрешения</span>

                        <strong>
                            {user?.permissions?.length ?? 0}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Дата регистрации</span>

                        <strong>
                            {user?.created_at
                                ? new Date(
                                    user.created_at
                                ).toLocaleDateString('ru-RU')
                                : '—'}
                        </strong>
                    </div>

                    <div className="detail-row">
                        <span>Последний вход</span>

                        <strong>
                            {user?.last_login_at
                                ? new Date(
                                    user.last_login_at
                                ).toLocaleString('ru-RU')
                                : '—'}
                        </strong>
                    </div>

                </div>

            </div>

        </section>
    );
}