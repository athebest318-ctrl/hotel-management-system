import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

import {
    Layers,
    BedDouble,
    Hotel,
    LayoutDashboard,
    Users,
    UserCircle,
    LogOut,
    Menu,
    X,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

export default function DashboardLayout() {
    const { user, logout, hasPermission } = useAuth();

    const [menuOpen, setMenuOpen] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const navigation = [
    {
        path: '/',
        label: 'Главная',
        icon: LayoutDashboard,
        visible: true,
    },
    {
        path: '/users',
        label: 'Пользователи',
        icon: Users,
        visible: hasPermission('users.view'),
    },
    {
        path: '/rooms',
        label: 'Номерной фонд',
        icon: Hotel,
        visible: hasPermission('rooms.view'),
    },
    {
        path: '/floors',
        label: 'Этажи',
        icon: Layers,
        visible: hasPermission('rooms.view'),
    },
    {
        path: '/room-types',
        label: 'Категории номеров',
        icon: BedDouble,
        visible: hasPermission('rooms.view'),
    },
    {
        path: '/profile',
        label: 'Мой профиль',
        icon: UserCircle,
        visible: true,
    },
];

    const handleLogout = async () => {
        setSubmitting(true);
        setError('');

        try {
            await logout();
        } catch {
            setError('Не удалось выйти из системы');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="admin-layout">

            {menuOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setMenuOpen(false)}
                />
            )}

            <aside
                className={`admin-sidebar ${
                    menuOpen ? 'sidebar-open' : ''
                }`}
            >
                <div className="sidebar-brand">
                    <Hotel size={30} />
                    <span>HOTEL.</span>
                </div>

                <div className="sidebar-caption">
                    УПРАВЛЕНИЕ
                </div>

                <nav className="sidebar-nav">
                    {navigation
                        .filter((item) => item.visible)
                        .map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === '/'}
                                onClick={() => setMenuOpen(false)}
                                className={({ isActive }) =>
                                    `sidebar-link ${
                                        isActive ? 'active' : ''
                                    }`
                                }
                            >
                                <item.icon size={20} />
                                <span>{item.label}</span>
                            </NavLink>
                        ))}
                </nav>

                <div className="sidebar-bottom">

                    {error && (
                        <p className="sidebar-error">
                            {error}
                        </p>
                    )}

                    <button
                        className="sidebar-link logout-button"
                        onClick={handleLogout}
                        disabled={submitting}
                    >
                        <LogOut size={20} />

                        <span>
                            {submitting
                                ? 'Выход...'
                                : 'Выйти'}
                        </span>
                    </button>

                </div>
            </aside>

            <div className="admin-main">

                <header className="admin-header">

                    <button
                        className="mobile-menu-button"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Открыть меню"
                    >
                        {menuOpen ? <X /> : <Menu />}
                    </button>

                    <span className="header-title">
                        Hotel Management System
                    </span>

                    <div className="header-user">

                        <div className="user-avatar">
                            {user?.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <strong>{user?.name}</strong>

                            <small>
                                {user?.roles
                                    ?.map((role) => role.name)
                                    .join(', ')}
                            </small>
                        </div>

                    </div>

                </header>

                <main className="admin-content">
                    <Outlet />
                </main>

            </div>
        </div>
    );
}