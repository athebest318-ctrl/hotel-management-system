import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, ShieldCheck } from 'lucide-react';

export default function DashboardPage() {
    const { user, logout } = useAuth();

    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const roles = user?.roles ?? [];
    const permissions = user?.permissions ?? [];

    const handleLogout = async () => {
        setSubmitting(true);
        setError('');

        try {
            await logout();
        } catch {
            setError('Не удалось завершить сессию');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="dashboard-preview">

            <div className="dashboard-card">

                <ShieldCheck size={48} color="#16a34a" />

                <h1>
                    Добро пожаловать, {user?.name ?? 'Пользователь'}!
                </h1>

                <p>Авторизация выполнена успешно.</p>

                <div className="profile-info">

                    <p>Email: {user?.email}</p>

                    <p>
                        Роли: {
                            roles.length > 0
                                ? roles.map(
                                    (role) => role.name
                                ).join(', ')
                                : 'Роли не назначены'
                        }
                    </p>

                    <p>
                        Количество разрешений: {permissions.length}
                    </p>

                </div>

                {error && (
                    <div className="alert-error">{error}</div>
                )}

                <button
                    className="primary-button"
                    disabled={submitting}
                    onClick={handleLogout}
                >
                    <LogOut size={18} />

                    {submitting
                        ? 'Выход...'
                        : 'Выйти из системы'}
                </button>

            </div>

        </main>
    );
}