import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../Auth/AuthContext";

const PrivateRoute = ({ children, requiredPermissions = [] }) => {
  const { token, permissions, isInitializing } = useAuth();
  const location = useLocation();
  
  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Not signed in (or the server rejected the stored session): go to login
  if (!token) {
    return <Navigate to="/AdminLogin" replace state={{ from: location }} />;
  }

  // Signed in but missing a permission this page needs: do not bounce to login (that loops),
  // send them to the dashboard instead.
  const hasPermission = requiredPermissions.every((perm) =>
    permissions.includes(perm)
  );
  if (!hasPermission) {
    return <Navigate to="/Admin" replace />;
  }

  return children;
};

export default PrivateRoute;
