import { useState } from 'react';
import type { FormEvent } from 'react';

import { Hotel, ArrowRight } from 'lucide-react';

import {
    Link,
    Navigate,
    useNavigate,
} from 'react-router-dom';

import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
    const { register, authenticated, loading } = useAuth();

    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
    });

    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        setSubmitting(true);
        setError('');

        try {
            await register(form);
            navigate('/', { replace: true });

        } catch (error) {
            if (axios.isAxiosError(error)) {
                const errors = error.response?.data?.errors;

                const messages = errors
                    ? Object.values(errors).flat().join(' ')
                    : error.response?.data?.message;

                setError(messages ?? 'Ошибка регистрации');
            } else {
                setError('Не удалось создать аккаунт');
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="loading-screen">
                Загрузка системы...
            </div>
        );
    }

    if (authenticated) {
        return <Navigate to="/" replace />;
    }

    return (
        <main className="register-layout">

            <div className="register-card">

                <div className="register-logo">
                    <Hotel size={30} />
                    HOTEL.
                </div>

                <h2>Создание аккаунта</h2>

                <p className="muted">
                    Зарегистрируйтесь как гость гостиницы
                </p>

                <form onSubmit={handleSubmit}>

                    {error && (
                        <div className="alert-error">
                            {error}
                        </div>
                    )}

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
                        type="tel"
                        placeholder="+7"
                        value={form.phone}
                        onChange={(event) =>
                            setForm({
                                ...form,
                                phone: event.target.value,
                            })
                        }
                    />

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

                    <label>Повторите пароль</label>

                    <input
                        type="password"
                        value={form.password_confirmation}
                        onChange={(event) =>
                            setForm({
                                ...form,
                                password_confirmation:
                                    event.target.value,
                            })
                        }
                        required
                    />

                    <button
                        type="submit"
                        className="primary-button"
                        disabled={submitting}
                    >
                        {submitting
                            ? 'Регистрация...'
                            : 'Создать аккаунт'}

                        <ArrowRight size={19} />
                    </button>

                </form>

                <p className="auth-link">
                    Уже есть аккаунт?{' '}
                    <Link to="/login">Войти</Link>
                </p>

            </div>

        </main>
    );
}