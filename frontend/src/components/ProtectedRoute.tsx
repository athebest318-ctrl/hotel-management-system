import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
    permission?: string;
}

export default function ProtectedRoute({
    permission,
}: Props) {

    const {
        loading,
        authenticated,
        hasPermission,
    } = useAuth();

    if (loading) {
        return (
            <div className="loading-screen">
                Загрузка системы...
            </div>
        );
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    if (permission && !hasPermission(permission)) {
        return (
            <div className="loading-screen">
                <h1>403</h1>
                <p>Недостаточно прав доступа</p>
            </div>
        );
    }

    return <Outlet />;
}