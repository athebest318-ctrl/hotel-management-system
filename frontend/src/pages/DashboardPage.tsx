import {
    ShieldCheck,
    KeyRound,
    UserCircle,
    CircleCheck,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
    const { user } = useAuth();

    const roles = user?.roles ?? [];
    const permissions = user?.permissions ?? [];

    const stats = [
        {
            title: 'Назначенные роли',
            value: roles.length,
            icon: ShieldCheck,
        },
        {
            title: 'Разрешения',
            value: permissions.length,
            icon: KeyRound,
        },
        {
            title: 'Статус аккаунта',
            value: user?.is_active ? 'Активен' : 'Неактивен',
            icon: CircleCheck,
        },
    ];

    return (
        <section>

            <div className="page-heading">
                <h1>Панель управления</h1>

                <p>
                    Добро пожаловать, {user?.name}!
                </p>
            </div>

            <div className="stats-grid">

                {stats.map((item) => (
                    <div
                        className="stat-card"
                        key={item.title}
                    >
                        <div className="stat-icon">
                            <item.icon size={23} />
                        </div>

                        <p>{item.title}</p>

                        <h2>{item.value}</h2>
                    </div>
                ))}

            </div>

            <div className="admin-panel">

                <h2>
                    <UserCircle size={23} />
                    Моя учётная запись
                </h2>

                <div className="detail-row">
                    <span>Имя</span>
                    <strong>{user?.name}</strong>
                </div>

                <div className="detail-row">
                    <span>Email</span>
                    <strong>{user?.email}</strong>
                </div>

                <div className="detail-row">
                    <span>Роли</span>
                    <strong>
                        {roles.map((role) => role.name).join(', ')}
                    </strong>
                </div>

                <div className="detail-row">
                    <span>Последний вход</span>
                    <strong>
                        {user?.last_login_at
                            ? new Date(
                                user.last_login_at
                            ).toLocaleString('ru-RU')
                            : 'Нет данных'}
                    </strong>
                </div>

            </div>

        </section>
    );
}