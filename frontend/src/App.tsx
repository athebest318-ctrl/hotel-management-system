import { useEffect, useState } from 'react';
import { api } from './services/api';
import './App.css';

interface HealthResponse {
    success: boolean;
    application: string;
    version: string;
    backend: string;
    database: string;
    status: string;
}

function App() {
    const [health, setHealth] = useState<HealthResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        api.get<HealthResponse>('/health', {
            signal: controller.signal,
        })
            .then((response) => {
                if (!controller.signal.aborted) {
                    setHealth(response.data);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError('Не удалось подключиться к серверу');
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, []);

    const checkHealth = async () => {
        setLoading(true);
        setError('');
        setHealth(null);

        try {
            const response = await api.get<HealthResponse>('/health');
            setHealth(response.data);
        } catch {
            setError('Не удалось подключиться к серверу');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="container">
            <header>
                <div className="subtitle">
                    HOTEL MANAGEMENT SYSTEM
                </div>
                <h1>Панель состояния системы</h1>
                <p>Этап 1 — настройка инфраструктуры</p>
            </header>

            <div className="cards">
                <div className="card">
                    <span>FRONTEND</span>
                    <h2>React</h2>
                    <div className="status success">
                        Работает
                    </div>
                </div>

                <div className="card">
                    <span>BACKEND</span>
                    <h2>Laravel 13</h2>
                    <div className={`status ${
                        health?.success ? 'success' : 'pending'
                    }`}>
                        {loading
                            ? 'Проверка...'
                            : health?.success
                                ? 'Подключён'
                                : 'Недоступен'}
                    </div>
                </div>

                <div className="card">
                    <span>DATABASE</span>
                    <h2>MySQL 8</h2>
                    <div className={`status ${
                        health?.database === 'connected'
                            ? 'success'
                            : 'pending'
                    }`}>
                        {loading
                            ? 'Проверка...'
                            : health?.database === 'connected'
                                ? 'Подключена'
                                : 'Нет подключения'}
                    </div>
                </div>
            </div>

            <section className="details">
                <h2>Ответ REST API</h2>

                {loading && <p>Проверяем соединение...</p>}

                {error && <p className="error">{error}</p>}

                {health && (
                    <pre>{JSON.stringify(health, null, 4)}</pre>
                )}

                <button
                    onClick={checkHealth}
                    disabled={loading}
                >
                    Проверить соединение
                </button>
            </section>

            <footer>
                Hotel Management System — 2026
            </footer>
        </main>
    );
}

export default App;