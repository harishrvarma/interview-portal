
import { Routes, Route, Navigate } from "react-router-dom";
import getBackendRoutes from "./backendRoutes";
import getFrontendRoutes from "./frontendRoutes";
import NotFound from "@/pages/NotFound";
import { useAuth } from "@/context/AuthContext";

function AdminRedirect() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={isAuthenticated ? "/admin/dashboard" : "/admin/login"} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Candidate Registration / Frontend Routes */}
      {getFrontendRoutes()}

      {/* Admin Panel / Backend Routes */}
      {getBackendRoutes()}

      {/* Redirects */}
      <Route path="/admin/*" element={<AdminRedirect />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
