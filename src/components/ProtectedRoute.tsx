import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../components/AuthContext";

const ProtectedRoute: React.FC<{ children: JSX.Element; role: string }> = ({
  children,
  role,
}) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/" />;
  }

  if (user.role !== role) {
    return <Navigate to="/" />;
  }

  // Render children if all checks pass
  return children;
};

export default ProtectedRoute;

