import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Mail, Lock, LogIn, Loader2 } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import TextInput from "@/components/frontend/core/form-elements/TextInput";
import logo from "@/assets/frontend/logo-1.svg";
import Alert from "@/components/backend/core/Alert";

export default function Login() {
  usePageTitle('Admin Login');
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Wait for auth initialization
  if (authLoading) {
    return null;
  }

  // Already logged in → redirect
  if (isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await login(form.email, form.password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full pt-[90px] pb-16 px-4 sm:px-8 flex flex-col justify-start items-center font-sans min-h-screen bg-[#EEEEEE] text-slate-800">
      {/* Top Center Logo */}
      <div className="mb-8">
        <img
          src={logo}
          alt="Logo"
          className="w-[200px] h-[60px] object-contain animate-fadeIn mx-auto"
        />
      </div>

      <div className="w-[480px] max-w-full mx-auto relative z-10">
        <div className="bg-white rounded-[24px] h-[438px] px-8 py-6 flex flex-col justify-center shadow-[0px_4px_4px_0px_rgba(0,0,0,0.1)] text-slate-800">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Admin Login
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              Sign in to the Admin Panel using your email address and password.
            </p>
          </div>

          {error && (
            <div className="mb-4">
              <Alert type="error" message={error} onClose={() => setError("")} />
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Email Address
              </label>
              <TextInput
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                disabled={loading}
                icon={Mail}
                focusColor="indigo"
              />
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Password
              </label>
              <TextInput
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                disabled={loading}
                icon={Lock}
                focusColor="indigo"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-6 py-2.5 border border-transparent text-sm font-bold rounded-xl text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500/40 disabled:opacity-50 disabled:pointer-events-none transition-all shadow-lg shadow-orange-500/10 mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
