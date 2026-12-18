
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, AlertCircle, Loader2 } from 'lucide-react';
import { useCandidateAuth } from '@/hooks/frontend/candidate';
import { useRegistrationStore } from '@/store/useRegistrationStore';
import ToastNotification from '@/components/frontend/core/ToastNotification';
import OverlayLoader from '@/components/frontend/core/OverlayLoader';
import TextInput from '@/components/frontend/core/form-elements/TextInput';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function CandidateLogin() {
  usePageTitle('Candidate Login');
  const navigate = useNavigate();
  const { formData, errors, loading, handleInputChange, login } = useCandidateAuth();
  const { setCandidateId } = useRegistrationStore();

  const [toast, setToast] = useState(null);

  const handleLoginSuccess = (data) => {
    if (data.candidate_id) {
      setCandidateId(data.candidate_id);
    }

    sessionStorage.setItem('allowed_entry', 'true');
    navigate('/home', { state: { fromLogin: true } });
  };

  const handleLoginFailure = (msg) => {
    setToast({ message: msg, type: 'error' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setToast(null);
    login(handleLoginSuccess, handleLoginFailure);
  };

  return (
    <div className="w-full pt-[117px] pb-16 px-4 sm:px-8 flex flex-col justify-start items-center font-sans">
      <div className="w-[480px] max-w-full mx-auto relative z-10">
        <div className="bg-white rounded-[24px] h-[438px] px-8 py-6 flex flex-col justify-center shadow-[0px_4px_4px_0px_rgba(0,0,0,0.1)] text-slate-800">

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-3 bg-orange-50 border border-orange-100 rounded-2xl text-orange-500 mb-4 shadow-sm">
              <LogIn className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Candidate Login
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your email and token to access your draft application
            </p>
          </div>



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
                value={formData.email}
                onChange={handleInputChange}
                placeholder="name@example.com"
                disabled={loading}
                icon={Mail}
                error={errors.email}
              />
            </div>

            {/* Token / Password Field */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                Password
              </label>
              <TextInput
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter your 32-character token"
                disabled={loading}
                icon={Lock}
                error={errors.password}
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

      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      {loading && <OverlayLoader message="Signing in..." />}
    </div>
  );
}
