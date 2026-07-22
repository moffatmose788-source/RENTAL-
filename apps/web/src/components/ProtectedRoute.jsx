import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * <ProtectedRoute roles={["property_owner", "super_admin"]}>
 *   <OwnerDashboard />
 * </ProtectedRoute>
 *
 * roles omitted = any signed-in user is allowed.
 */
export function ProtectedRoute({ children, roles }) {
  const { firebaseUser, role, loading } = useAuth();

  if (loading) {
    return <div className="p-10 text-center text-gray-400">Loading…</div>;
  }
  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
