import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function AdminRoute({ children }) {
    const { currentUser } = useAuth();

    if (!currentUser) return <Navigate to="/login" />;

    // Nếu role không phải admin -> Đá về trang chủ
    if (currentUser.role !== 'admin') {
        return <Navigate to="/" />;
    }

    return <div className="py-8">{children}</div>;
}

export default AdminRoute;
