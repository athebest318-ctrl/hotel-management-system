import { useState } from 'react';
import type { FormEvent } from 'react';

import {
    Hotel,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    ShieldCheck,
} from 'lucide-react';

import {
    Link,
    Navigate,
    useNavigate,
} from 'react-router-dom';

import axios from 'axios';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
    const { login, authenticated, loading } = useAuth();

    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        setSubmitting(true);
        setError('');

        try {
            await login({ email, password });

            navigate('/', { replace: true });

        } catch (error) {
            if (axios.isAxiosError(error)) {
                setError(
                    error.response?.data?.errors?.email?.[0]
                    ?? error.response?.data?.message
                    ?? 'Ошибка подключения к серверу'
                );
            } else {
                setError('Не удалось выполнить вход');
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
        <main className="auth-layout">
            <section className="auth-brand">

                <div className="brand-logo">
                    <Hotel size={32} />
                    <span>HOTEL.</span>
                </div>

                <div className="brand-content">
                    <span className="eyebrow">
                        HOTEL MANAGEMENT SYSTEM
                    </span>

                    <h1>
                        Управляйте гостиницей.
                        <br />
                        <span>Эффективно.</span>
                    </h1>

                    <p>
                        Единая платформа для управления номерами,
                        гостями, бронированиями и финансами.
                    </p>
                </div>

                <div className="brand-footer">
                    <ShieldCheck size={18} />
                    Защищённая система управления
                </div>

            </section>

            <section className="auth-section">

                <div className="auth-card">

                    <span className="eyebrow">
                        ЛИЧНЫЙ КАБИНЕТ
                    </span>

                    <h2>Добро пожаловать</h2>

                    <p className="muted">
                        Войдите в свою учётную запись
                    </p>

                    <form onSubmit={handleSubmit}>

                        {error && (
                            <div className="alert-error">
                                {error}
                            </div>
                        )}

                        <label>Email</label>

                        <div className="input-group">
                            <Mail size={19} />

                            <input
                                type="email"
                                placeholder="admin@hotel.kz"
                                value={email}
                                onChange={(event) =>
                                    setEmail(event.target.value)
                                }
                                autoComplete="email"
                                required
                            />
                        </div>

                        <label>Пароль</label>

                        <div className="input-group">
                            <LockKeyhole size={19} />

                            <input
                                type={
                                    showPassword
                                        ? 'text'
                                        : 'password'
                                }
                                placeholder="Введите пароль"
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="icon-button"
                                onClick={() =>
                                    setShowPassword(!showPassword)
                                }
                                aria-label="Показать или скрыть пароль"
                            >
                                {showPassword
                                    ? <EyeOff size={19} />
                                    : <Eye size={19} />}
                            </button>

                        </div>

                        <button
                            className="primary-button"
                            disabled={submitting}
                            type="submit"
                        >
                            {submitting
                                ? 'Выполняется вход...'
                                : 'Войти в систему'}

                            <ArrowRight size={19} />
                        </button>

                    </form>

                    <p className="auth-link">
                        Нет аккаунта?{' '}
                        <Link to="/register">
                            Зарегистрироваться
                        </Link>
                    </p>

                </div>

                <div className="copyright">
                    © 2026 Hotel Management System
                </div>

            </section>
        </main>
    );
}