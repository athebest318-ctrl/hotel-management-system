import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import DashboardLayout from './layouts/DashboardLayout';
import UsersPage from './pages/UsersPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';

import './styles/auth.css';
import './styles/dashboard.css';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>

                <Routes>

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/register"
                        element={<RegisterPage />}
                    />

                    <Route element={<ProtectedRoute />}>

                        <Route element={<DashboardLayout />}>

                            <Route
                                index
                                element={<DashboardPage />}
                            />

                            <Route
                                path="profile"
                                element={<ProfilePage />}
                            />

                            <Route
                                element={
                                    <ProtectedRoute permission="users.view" />
                                }
                            >
                                <Route
                                    path="users"
                                    element={<UsersPage />}
                                />
                            </Route>

                        </Route>

                    </Route>

                    <Route
                        path="*"
                        element={<Navigate to="/" replace />}
                    />

                </Routes>

            </AuthProvider>
        </BrowserRouter>
    );
}