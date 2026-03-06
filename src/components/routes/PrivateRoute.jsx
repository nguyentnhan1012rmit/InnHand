import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function PrivateRoute({ children }) {
    const { currentUser } = useAuth();
    return currentUser ? <div className="py-8">{children}</div> : <Navigate to="/login" />;
}

export default PrivateRoute;
