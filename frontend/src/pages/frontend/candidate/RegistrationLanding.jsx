
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Loader2,
  ArrowRight,
  Sparkles,
  History,
  AlertCircle,
  Clock,
  Calendar,
  Info,
  Check,
  Copy
} from 'lucide-react';
import { useRegistrationStore } from '@/store/useRegistrationStore';
import Button from '@/components/frontend/core/Button';
import FutureState from '@/components/frontend/candidate/registration/FutureState';
import ClosedState from '@/components/frontend/candidate/registration/ClosedState';
import UnpublishedState from '@/components/frontend/candidate/registration/UnpublishedState';
import AlreadySubmittedCard from '@/components/frontend/candidate/registration/AlreadySubmittedCard';
import { formatDate } from '@/utils/formatDate';
import { usePageTitle } from '@/hooks/usePageTitle';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

axios.defaults.withCredentials = true;

export default function RegistrationLanding() {
  const { assessment_url_key } = useParams();
  const navigate = useNavigate();
  const resetStore = useRegistrationStore((state) => state.resetStore);

  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState(null);
  usePageTitle(assessment?.title || 'Registration');
  const [errorMessage, setErrorMessage] = useState('');
  const [mode, setMode] = useState('select'); // select, token
  const [tokenInput, setTokenInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [alreadySubmittedData, setAlreadySubmittedData] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCopyText = (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(err => {
          console.error('Failed to copy using clipboard API, trying fallback:', err);
          fallbackCopyText(text);
        });
    } else {
      fallbackCopyText(text);
    }
  };

  const fallbackCopyText = (text) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Fallback failed', err);
    }
    document.body.removeChild(textArea);
  };

  const [sessionExpired] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('session_expired') === 'true';
  });
  const [saveSuccess] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('save_success') === 'true';
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('save_success') === 'true' || params.get('session_expired') === 'true') {
      navigate(`/drive/reg/${assessment_url_key}`, { replace: true });
    }
  }, [assessment_url_key, navigate]);

  // Clear initialization flag on landing mount so transition to /n or /e is detected as a new entry
  useEffect(() => {
    sessionStorage.removeItem('registration_initialized');
  }, []);

  // 1. Initial Assessment Verification Check
  useEffect(() => {
    if (!assessment_url_key) {
      navigate('/404', { replace: true });
      return;
    }

    const checkAssessment = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/frontend/registration/${assessment_url_key}`);
        if (response.data?.success) {
          setAssessment(response.data.data);
        } else {
          navigate('/404', { replace: true });
        }
      } catch (err) {
        console.error('Error fetching assessment info:', err);
        if (err.response?.status === 404) {
          navigate('/404', { replace: true });
        } else {
          setErrorMessage(err.response?.data?.error?.message || err.message || 'Failed to load assessment details.');
        }
      } finally {
        setLoading(false);
      }
    };

    checkAssessment();
  }, [assessment_url_key, navigate]);

  const handleStartNew = async () => {
    try {
      await axios.post(`${API_BASE_URL}/frontend/registration/clear-session`);
    } catch (err) {
      console.error('Failed to clear backend draft session:', err);
    }
    // Set allowed entry flag in sessionStorage
    sessionStorage.setItem('allowed_entry', 'true');
    // Reset Zustand data for first time only when starting new
    resetStore();
    navigate(`/drive/reg/${assessment_url_key}/n`);
  };

  const handleVerifyToken = async (e) => {
    e.preventDefault();
    if (!tokenInput.trim()) {
      setTokenError('Please enter your draft token');
      return;
    }

    setVerifying(true);
    setTokenError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/frontend/registration/verify-token`, {
        token: tokenInput.trim(),
        assessment_id: assessment?.assessment_id
      });

      if (response.data?.success) {
        // Set allowed entry flag in sessionStorage
        sessionStorage.setItem('allowed_entry', 'true');
        // Reset Zustand data for first time only when continuing existing, so fresh db state will load
        resetStore();
        navigate(`/drive/reg/${assessment_url_key}/e`);
      } else {
        if (response.data?.is_submitted) {
          setAlreadySubmittedData({
            registrationNumber: response.data.registration_number
          });
        } else {
          setTokenError(response.data?.message || 'Invalid token. Please try again.');
        }
      }
    } catch (err) {
      setTokenError(err.response?.data?.message || 'Error verifying token. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-800">
        <div className="flex flex-col items-center">
          <Loader2 className="h-12 w-12 animate-spin text-slate-600 mb-4" />
          <p className="text-sm text-slate-600 font-medium animate-pulse">Checking assessment information...</p>
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-800 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-8 shadow-xl text-center">
          <AlertCircle className="mx-auto h-16 w-16 text-red-500 mb-4 animate-bounce" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Registration Error</h2>
          <p className="text-sm text-slate-500 mb-6">{errorMessage}</p>
          <Button variant="secondary" onClick={() => window.location.reload()} className="w-full">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (assessment?.status === 'FUTURE') {
    return <FutureState assessment={assessment} />;
  }

  if (assessment?.status === 'CLOSED') {
    return <ClosedState assessment={assessment} />;
  }

  if (assessment?.status === 'UNPUBLISHED') {
    return <UnpublishedState assessment={assessment} />;
  }

  if (alreadySubmittedData) {
    return (
      <AlreadySubmittedCard
        registrationNumber={alreadySubmittedData.registrationNumber}
        onBack={() => {
          setAlreadySubmittedData(null);
          setMode('select');
          setTokenInput('');
        }}
      />
    );
  }

  return (
    <div className="w-full py-12 px-4 sm:px-8 lg:px-12 xl:px-16 flex flex-col justify-start items-center font-sans">
      <div className="w-full max-w-[980px] mx-auto relative z-10">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">

            {/* Left Column: Assessment details */}
            <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-start relative overflow-hidden text-slate-700">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-yellow-400 to-blue-600"></div>

              <div className="space-y-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-600 border border-blue-200 mb-4">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Registration Open
                  </span>

                  <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 leading-tight mb-3">
                    {assessment?.title || 'Candidate Registration'}
                  </h1>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {assessment?.college_name || 'Please choose your application type in order to register or continue your saved progress.'}
                  </p>
                </div>

                {/* Timings */}
                <div className="space-y-4 pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-500 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-500" />
                    Timings
                  </h3>

                  <div className="grid grid-cols-1 gap-3">
                    <div className="bg-white border border-slate-200 p-3 rounded-2xl flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-blue-500 mt-0.5" />
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold">Started On</p>
                        <p className="text-xs font-bold text-slate-800 mt-0.5">
                          {assessment?.registration_start_at ? formatDate(assessment.registration_start_at) : 'Immediate Access'}
                        </p>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 p-3 rounded-2xl flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="text-[10px] text-slate-500 font-bold">Closes On</p>
                        <p className="text-xs font-bold text-slate-800 mt-0.5">
                          {assessment?.registration_end_at ? formatDate(assessment.registration_end_at) : 'Indefinite'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-500 flex items-center gap-2">
                    <Info className="h-4 w-4 text-blue-500" />
                    Help
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    A draft token is automatically generated once you complete Step 1 (Personal Info). You can use it to resume your application at any time.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Choices / Token Inputs */}
            <div className="md:col-span-7 bg-white p-6 sm:p-8 flex flex-col justify-start text-slate-800">
              {sessionExpired && (
                <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                  <span>Your session has expired. Please try again.</span>
                </div>
              )}
              {saveSuccess && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-250 text-emerald-900 text-sm font-semibold flex items-center gap-2 animate-fadeIn">
                  <Check className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                  <span>Your application has been submitted successfully!</span>
                </div>
              )}
              {mode === 'select' ? (
                <div className="space-y-6">
                  <div className="text-center md:text-left mb-6">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Onboarding Portal</h2>
                    <p className="text-sm text-slate-500 mt-1">Please select an action below to proceed with your application.</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {/* Option A: Start New */}
                    <button
                      type="button"
                      onClick={handleStartNew}
                      className="flex items-center justify-between p-6 bg-white border-2 border-slate-100 hover:border-blue-600 rounded-2xl text-left transition-all hover:shadow-lg group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <Sparkles className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-base">New Application</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-sm">
                            Start a fresh registration. <br /> <b>Note:</b> any previously saved draft will be overwritten.
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                    </button>

                    {/* Option B: Continue Existing */}
                    <button
                      type="button"
                      onClick={() => setMode('token')}
                      className="flex items-center justify-between p-6 bg-white border-2 border-slate-100 hover:border-orange-500 rounded-2xl text-left transition-all hover:shadow-lg group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-3 bg-orange-50 text-orange-600 rounded-xl group-hover:bg-orange-500 group-hover:text-white transition-colors">
                          <History className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-base">Continue Application</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-sm">
                            Resume where you left off using your saved draft token.
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Resume Application</h2>
                    <p className="text-sm text-slate-500 mt-1">Please enter the draft token generated when you saved your progress.</p>
                  </div>

                  <form onSubmit={handleVerifyToken} className="space-y-4">
                    <div>
                      <label className="block text-[14px] font-bold text-[#000000] mb-2">Draft Token</label>
                      <input
                        type="text"
                        value={tokenInput}
                        onChange={(e) => {
                          setTokenInput(e.target.value);
                          setTokenError('');
                        }}
                        placeholder="e.g. 5d5a6396e671b..."
                        disabled={verifying}
                        className="w-full rounded-lg border px-4 py-2.5 text-sm bg-white border-[#AAAAAA] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                      />
                      {tokenError && (
                        <p className="mt-2 text-xs text-red-500 font-semibold flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5" />
                          {tokenError}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-3 justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('select');
                          setTokenError('');
                        }}
                        disabled={verifying}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm font-bold transition-colors hover:bg-slate-50"
                      >
                        Back
                      </button>
                      <Button
                        type="submit"
                        disabled={verifying}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl transition-all"
                      >
                        {verifying ? (
                          <span className="flex items-center gap-1">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Verifying...
                          </span>
                        ) : (
                          'Submit Token'
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
