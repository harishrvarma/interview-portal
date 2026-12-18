
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { usePageTitle } from '@/hooks/usePageTitle';
import {
  User,
  Lock,
  Briefcase,
  Key,
  LogOut,
  Calendar,
  FileCheck,
  CheckCircle,
  AlertCircle,
  ClipboardList,
  Tag,
  Timer
} from 'lucide-react';
import { useCandidateDashboard, useExamCountdown } from '@/hooks/frontend/candidate';
import { useRegistrationStore } from '@/store/useRegistrationStore';
import OverlayLoader from '@/components/frontend/core/OverlayLoader';
import ToastNotification from '@/components/frontend/core/ToastNotification';
import TextInput from '@/components/frontend/core/form-elements/TextInput';
import InstructionsModal from '@/components/frontend/candidate/InstructionsModal';
import Button from '@/components/frontend/core/Button';
import { formatDate } from '@/utils/formatDate';

function PaperRow({ cp, cameraAuthorized, cameraHardwareAvailable }) {
  const navigate = useNavigate();
  const [showFullscreenPrompt, setShowFullscreenPrompt] = React.useState(false);
  const [showInstructionsModal, setShowInstructionsModal] = React.useState(false);
  const paperTitle = cp.paper?.title || 'Exam Paper';
  const examStartAt = cp.assessmentPaper?.exam_start_at;
  const examEndAt = cp.assessmentPaper?.exam_end_at;
  const urlKey = cp.assessmentPaper?.url_key;

  const { timeLeft, showTimer } = useExamCountdown(examStartAt);

  const formatHms = (ms) => {
    const hours = Math.floor(ms / 1000 / 60 / 60);
    const minutes = Math.floor((ms / 1000 / 60) % 60);
    const seconds = Math.floor((ms / 1000) % 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const rule = cp.rule;
  let actionComponent = null;
  let rightSideComponent = null;

  // Dynamically determine action based on rule columns (allow_entry, can_modify_answers) and started_at
  if (rule && rule.allow_entry === 1 && urlKey) {
    const hasStarted = !!cp.started_at;
    const canModify = rule.can_modify_answers === 1 || rule.can_modify_answers === true;

    if (!hasStarted) {
      // Case 1: Paper not yet started → "Start Your Paper"
      const handleStartExam = (e) => {
        e.preventDefault();
        setShowInstructionsModal(true);
      };

      const handleEnterFullscreenAndStart = () => {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
        if (req) {
          req.call(el).catch(() => { }).finally(() => navigate(`/drive/exam/${urlKey}`));
        } else {
          navigate(`/drive/exam/${urlKey}`);
        }
      };

      actionComponent = (
        <>
          <Button
            onClick={handleStartExam}
            variant="primary"
            className="h-[36px] shadow-[0px_1px_2px_rgba(249,115,22,0.1)] rounded-[6px] select-none text-[14px] font-bold"
          >
            Start Your Paper →
          </Button>

          {/* Fullscreen Prompt Modal */}
          {showFullscreenPrompt && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
              <div className="max-w-sm w-full mx-4 bg-slate-900 rounded-2xl p-8 text-center space-y-5 shadow-2xl border border-slate-700">
                <div className="mx-auto w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V6a2 2 0 012-2h2M4 16v2a2 2 0 002 2h2m8-16h2a2 2 0 012 2v2m0 8v2a2 2 0 01-2 2h-2" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-black text-white tracking-tight mb-2">Fullscreen Required</h2>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    This exam must be taken in fullscreen mode.<br />
                    Exiting fullscreen will be recorded as a <span className="text-orange-400 font-semibold">violation</span>.
                  </p>
                </div>
                <button
                  onClick={handleEnterFullscreenAndStart}
                  className="w-full py-3 px-6 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold text-sm rounded-xl transition-all duration-150 shadow-lg shadow-orange-500/30"
                >
                  Enter Fullscreen & Begin Exam →
                </button>
                <button
                  onClick={() => setShowFullscreenPrompt(false)}
                  className="w-full py-2 px-6 text-slate-500 hover:text-slate-300 text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Instructions Modal */}
          {showInstructionsModal && (
            <InstructionsModal
              show={showInstructionsModal}
              onClose={() => setShowInstructionsModal(false)}
              instructions={cp.assessmentPaper?.instructions}
              onConfirm={() => {
                setShowInstructionsModal(false);
                setTimeout(() => {
                  setShowFullscreenPrompt(true);
                }, 100);
              }}
            />
          )}
        </>
      );
    } else if (hasStarted && !canModify) {
      // Case 2: Paper started + can_modify_answers = 0 → View mode (no fullscreen, direct navigate)
      const handleViewPaper = () => {
        navigate(`/drive/exam/${urlKey}?view=1`);
      };

      actionComponent = (
        <Button
          onClick={handleViewPaper}
          variant="primary"
          className="h-[36px] shadow-[0px_1px_2px_rgba(249,115,22,0.1)] rounded-[6px] select-none text-[14px] font-bold"
        >
          View Your Paper →
        </Button>
      );
    } else if (hasStarted && canModify) {
      // Case 3: Paper started + can_modify_answers = 1 → Continue / Resume with fullscreen
      const handleContinueExam = (e) => {
        e.preventDefault();
        setShowFullscreenPrompt(true);
      };

      const handleEnterFullscreenAndResume = () => {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
        if (req) {
          req.call(el).catch(() => { }).finally(() => navigate(`/drive/exam/${urlKey}`));
        } else {
          navigate(`/drive/exam/${urlKey}`);
        }
      };

      actionComponent = (
        <>
          <Button
            onClick={handleContinueExam}
            variant="primary"
            className="h-[36px] shadow-[0px_1px_2px_rgba(249,115,22,0.1)] rounded-[6px] select-none text-[14px] font-bold"
          >
            Continue with Your Paper →
          </Button>

          {/* Fullscreen Prompt Modal */}
          {showFullscreenPrompt && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
              <div className="max-w-sm w-full mx-4 bg-slate-900 rounded-2xl p-8 text-center space-y-5 shadow-2xl border border-slate-700">
                <div className="mx-auto w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V6a2 2 0 012-2h2M4 16v2a2 2 0 002 2h2m8-16h2a2 2 0 012 2v2m0 8v2a2 2 0 01-2 2h-2" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-black text-white tracking-tight mb-2">Fullscreen Required</h2>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    This exam must be resumed in fullscreen mode.<br />
                    Exiting fullscreen will be recorded as a <span className="text-orange-400 font-semibold">violation</span>.
                  </p>
                </div>
                <button
                  onClick={handleEnterFullscreenAndResume}
                  className="w-full py-3 px-6 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold text-sm rounded-xl transition-all duration-150 shadow-lg shadow-orange-500/30"
                >
                  Enter Fullscreen & Continue →
                </button>
                <button
                  onClick={() => setShowFullscreenPrompt(false)}
                  className="w-full py-2 px-6 text-slate-500 hover:text-slate-300 text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      );
    }
  }

  // Show countdown timer when exam starts within the next hour
  if (rule && rule.paper_timeframe_code === 'FUTURE' && showTimer && cp.rule?.can_view_countdown) {
    rightSideComponent = (
      <div style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
        padding: '0 10px',
        height: '28px',
        background: '#FFF4ED',
        border: '1px solid #F97316',
        borderRadius: '6px',
        opacity: 1,
        flexShrink: 0
      }}
      >
        <Timer className="flex-shrink-0" style={{ width: '13px', height: '13px', color: '#F97316' }} />
        <span style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 700,
          fontSize: '11px',
          color: '#F97316'
        }}>
          Start in&nbsp;
        </span>
        <span style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 800,
          fontSize: '11px',
          color: '#1E293B'
        }}>
          <span className="bold"> {formatHms(timeLeft)}</span>
        </span>
      </div>
    );
  }

  let badgeColorClass = 'text-amber-600 bg-amber-50 border-amber-100';
  if (rule) {
    if (rule.ui_severity_code === 'info') {
      badgeColorClass = 'text-blue-600 bg-blue-50 border-blue-100';
    } else if (rule.ui_severity_code === 'success') {
      badgeColorClass = 'text-emerald-600 bg-emerald-50 border-emerald-100';
    } else if (rule.ui_severity_code === 'error') {
      badgeColorClass = 'text-rose-600 bg-rose-50 border-rose-100';
    }
  }

  return (
    <div
      className={`box-border flex flex-col items-start p-[16px] gap-[8px] w-full max-w-full bg-white border border-[rgba(226,232,240,0.5)] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] ${actionComponent ? 'min-h-[176px]' : 'min-h-0'
        }`}
    >
      {/* Top Row: Title & Badge on Left, Timer on Right */}
      <div className="flex flex-row items-center p-0 gap-[16px] w-full max-w-full h-[20px] justify-between min-w-0">
        <div className="flex flex-row items-center p-0 gap-[16px] h-[20px] min-w-0 flex-1">
          {/* Paper Title Icon + Name + Badge */}
          <div className="flex flex-row items-center p-0 gap-[8px] min-w-0 flex-1">
            <ClipboardList className="h-[16px] w-[16px] text-[#F97316] flex-shrink-0" />
            <span className="font-bold text-[14px] leading-[20px] text-[#1E293B] flex items-center select-none truncate min-w-0" title={paperTitle}>
              {paperTitle}
            </span>
            {rule && (
              /* Background Status Badge */
              <div className={`box-border flex flex-row items-center py-[2px] px-[8px] w-auto h-[20px] border rounded-[6px] flex-shrink-0 ${badgeColorClass}`}>
                <span className="w-auto h-[16px] font-bold text-[12px] leading-[16px] flex items-center select-none whitespace-nowrap">
                  {rule.display_title}
                </span>
              </div>
            )}
          </div>
        </div>

        {rightSideComponent && (
          <div className="flex items-center gap-2 h-[20px] flex-shrink-0">
            {rightSideComponent}
          </div>
        )}
      </div>

      {/* Middle Row: Rule Sub-Message */}
      {rule?.display_sub_message && (
        /* Margin */
        <div className="flex flex-col items-start pt-[4px] pb-0 px-0 w-full max-w-full h-[38px]">
          {/* Container */}
          <div className="flex flex-col items-start py-[1.5px] px-0 w-full max-w-full h-[34px]">
            <p className="w-full max-w-full h-[32px] font-semibold text-[12px] leading-[16px] text-[#64748B] flex items-center select-none">
              {rule.display_sub_message}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Row: Action Button */}
      {actionComponent && (
        /* Margin */
        <div className="flex flex-col items-start py-[16px] px-0 w-full max-w-full h-[68px]">
          {/* Container */}
          <div className="flex flex-row items-center p-0 w-full max-w-full h-[36px]">
            {actionComponent}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CandidateHome() {
  usePageTitle('Candidate Home');
  const navigate = useNavigate();
  const location = useLocation();
  const { resetStore } = useRegistrationStore();
  const {
    profile,
    drives,
    profileLoading,
    drivesLoading,
    changePasswordLoading,
    passwordData,
    passwordErrors,
    handlePasswordInputChange,
    fetchProfile,
    fetchDrives,
    changePassword,
    logout,
    getPaperStatus,
    showInstructions,
    openInstructions,
    closeInstructions
  } = useCandidateDashboard();

  const [activeTab, setActiveTab] = useState('drives'); // 'drives', 'password', 'profile'
  const [toast, setToast] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [cameraAuthorized, setCameraAuthorized] = useState(true);
  const [cameraHardwareAvailable, setCameraHardwareAvailable] = useState(true);

  const isCameraRequired = drives.some(item => item.assessment?.camera_required === true);

  useEffect(() => {
    if (activeTab !== 'drives') return;

    if (!isCameraRequired) {
      setCameraHardwareAvailable(true);
      setCameraAuthorized(true);
      return;
    }

    const requestCameraPermission = async () => {
      try {
        if (!navigator.mediaDevices) {
          console.warn('[Home] navigator.mediaDevices is not available (insecure context or unsupported browser)');
          setCameraHardwareAvailable(false);
          setCameraAuthorized(false);
          return;
        }

        // 1. Check if camera hardware is physically connected
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some(device => device.kind === 'videoinput');

        if (!hasCamera) {
          setCameraHardwareAvailable(false);
          setCameraAuthorized(false);
          return;
        }

        setCameraHardwareAvailable(true);

        // 2. Request camera stream to trigger browser prompt
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });

        // Stop stream tracks immediately to turn off webcam indicator light
        stream.getTracks().forEach(track => track.stop());
        setCameraAuthorized(true);
      } catch (err) {
        console.warn('[Home] Camera access request failed:', err);
        setCameraAuthorized(false);
      }
    };

    requestCameraPermission();

    // Listen for plug-and-play camera changes
    const handleDeviceChange = () => {
      requestCameraPermission();
    };

    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    }

    return () => {
      if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
      }
    };
  }, [activeTab, isCameraRequired]);

  useEffect(() => {
    if (location.state?.error) {
      setToast({ message: location.state.error, type: 'error' });
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.fromLogin) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  useEffect(() => {
    // Fetch profile and drives on mount
    fetchProfile((err) => {
      // If unauthorized, redirect to login
      navigate('/login');
    });
    fetchDrives((err) => {
      setToast({ message: err, type: 'error' });
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchDrives((err) => {
        console.error('Failed to poll drives status:', err);
      }, true); // silent polling
    }, 30000); // Poll every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout(
      () => {
        resetStore();
        navigate('/login');
      },
      (err) => {
        setToast({ message: err, type: 'error' });
      }
    );
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    changePassword(
      (msg) => {
        setToast({ message: msg, type: 'success' });
      },
      (msg) => {
        setErrorMessage(msg);
        setToast({ message: msg, type: 'error' });
      }
    );
  };

  const showLoader = profileLoading || drivesLoading || changePasswordLoading;

  return (
    <div className="w-full pt-[24px] pb-10 px-[24px] flex flex-col justify-start items-center font-sans">
      <div className="w-full relative z-10 space-y-6">

        {/* Welcome Dashboard Header Card */}
        {profile && (
          <div className="bg-white rounded-[24px] h-[130px] p-[32px] shadow-[0px_4px_4px_rgba(0,0,0,0.1)] flex flex-row justify-between items-center w-full">
            <div className="flex flex-row items-center p-0 gap-[16px] w-[433px] h-[66px]">
              <div className="box-border flex flex-col items-start p-[16px] w-[66px] h-[66px] bg-[#FFF7ED] border border-[#FFEDD5] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[16px] flex-shrink-0 justify-center items-center">
                <User className="h-[32px] w-[32px] text-[#F97316]" />
              </div>
              <div className="flex flex-col items-start p-0 w-[351px] h-[52px]">
                <div className="flex flex-col items-start p-0 w-[351px] h-[32px]">
                  <h1 className="w-[272.27px] h-[32px] font-black text-[#0F172A] text-[24px] leading-[32px] tracking-[-0.6px] flex items-center select-none truncate">
                    Welcome, {profile.first_name}
                  </h1>
                </div>
                <div className="flex flex-col items-start p-0 w-[351px] h-[20px]">
                  <p className="w-[351px] h-[20px] font-normal text-[#64748B] text-[14px] leading-[20px] flex items-center select-none truncate">
                    {profile.email}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="box-border flex flex-row items-center py-[10px] px-[20px] gap-[8px] w-[124.47px] h-[42px] bg-[#FEF2F2] border border-[#FEE2E2] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] rounded-[12px] hover:bg-red-100/80 transition-all select-none"
            >
              <LogOut className="h-[16px] w-[16px] text-[#DC2626] flex-shrink-0" />
              <span className="w-[58.47px] h-[20px] font-bold text-[14px] leading-[20px] text-[#DC2626] flex items-center justify-center">
                Sign Out
              </span>
            </button>
          </div>
        )}

        {/* Main Tab Controller Layout */}
        <div className="flex flex-col md:flex-row gap-[24px] md:items-stretch items-start w-full">

          {/* Tabs Menu Panel */}
          <div className="bg-white rounded-[24px] w-full md:w-[400px] min-h-[585px] p-[16px] shadow-[0px_4px_4px_rgba(0,0,0,0.1)] flex flex-row md:flex-col gap-[8px] overflow-x-auto md:overflow-x-visible flex-shrink-0 text-slate-800">
            <button
              onClick={() => {
                setActiveTab('drives');
              }}
              className={`box-border flex flex-row items-center py-[12px] pl-[16px] pr-[16px] md:pr-[112.98px] gap-[12px] w-full md:w-[368px] h-[44px] rounded-[12px] select-none transition-all duration-200 ${activeTab === 'drives'
                ? 'bg-[#EEEEEE] text-black font-bold'
                : 'bg-transparent text-[#475569] hover:bg-slate-50'
                }`}
            >
              <Briefcase className={`h-[16px] w-[16px] flex-shrink-0 transition-colors ${activeTab === 'drives' ? 'text-black' : 'text-[#475569]'
                }`} />
              <span className={`w-[79px] h-[20px] font-bold text-[14px] leading-[20px] flex items-center select-none truncate transition-colors ${activeTab === 'drives' ? 'text-black' : 'text-[#475569]'
                }`}>
                Your Drives
              </span>
            </button>
            <button
              onClick={() => setActiveTab('password')}
              className={`box-border flex flex-row items-center py-[12px] pl-[16px] pr-[16px] md:pr-[68.39px] gap-[12px] w-full md:w-[368px] h-[44px] rounded-[12px] select-none transition-all duration-200 ${activeTab === 'password'
                ? 'bg-[#EEEEEE] text-black font-bold'
                : 'bg-transparent text-[#475569] hover:bg-slate-50'
                }`}
            >
              <Key className={`h-[16px] w-[16px] flex-shrink-0 transition-colors ${activeTab === 'password' ? 'text-black' : 'text-[#475569]'
                }`} />
              <span className={`w-[124px] h-[20px] font-bold text-[14px] leading-[20px] flex items-center select-none truncate transition-colors ${activeTab === 'password' ? 'text-black' : 'text-[#475569]'
                }`}>
                Change Password
              </span>
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`box-border flex flex-row items-center py-[12px] pl-[16px] pr-[16px] md:pr-[122.44px] gap-[12px] w-full md:w-[368px] h-[44px] rounded-[12px] select-none transition-all duration-200 ${activeTab === 'profile'
                ? 'bg-[#EEEEEE] text-black font-bold'
                : 'bg-transparent text-[#475569] hover:bg-slate-50'
                }`}
            >
              <User className={`h-[16px] w-[16px] flex-shrink-0 transition-colors ${activeTab === 'profile' ? 'text-black' : 'text-[#475569]'
                }`} />
              <span className={`w-[69px] h-[20px] font-bold text-[14px] leading-[20px] flex items-center select-none truncate transition-colors ${activeTab === 'profile' ? 'text-black' : 'text-[#475569]'
                }`}>
                My Profile
              </span>
            </button>
          </div>

          {/* Dynamic Content Pane */}
          <div className="flex-1 min-w-0 bg-white rounded-[24px] p-[32px] shadow-[0px_4px_4px_0px_rgba(0,0,0,0.1)] min-h-[585px] flex flex-col">

            {/* Tab: Drives List */}
            {activeTab === 'drives' && (
              <div className="space-y-6">
                <div className="border-b border-[#F1F5F9] pb-4 w-full">
                  <h2 className="text-xl font-bold text-slate-900 w-full h-[28px] overflow-hidden truncate">Your Registered Drives</h2>
                  <p className="font-normal text-[14px] leading-[20px] text-[#64748B] w-full h-[20px] overflow-hidden truncate mt-1">Drives and recruitment processes you have participated or registered in.</p>
                </div>

                {drives.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="p-4 bg-slate-50 rounded-2xl text-slate-400 mb-4 border border-slate-100">
                      <ClipboardList className="h-10 w-10" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">No registered drives found</h3>
                    <p className="text-sm text-slate-500 max-w-sm mt-1">You are not currently registered in any upcoming campus recruitment drives.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {!cameraHardwareAvailable && (
                      <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl flex items-start gap-3 text-sm shadow-sm animate-pulse">
                        <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block uppercase tracking-wider mb-0.5">Webcam Required</span>
                          We could not detect any camera connected to your system. Please connect a working webcam device to take your assigned exam papers.
                        </div>
                      </div>
                    )}
                    {cameraHardwareAvailable && !cameraAuthorized && (
                      <div className="bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-xl flex items-start gap-3 text-sm shadow-sm">
                        <AlertCircle className="h-5 w-5 text-rose-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block uppercase tracking-wider mb-0.5">Camera Permission Blocked</span>
                          Webcam access is blocked. Please click the site settings icon (the lock icon next to the URL address bar) and select **Allow** for the camera to start your exam.
                        </div>
                      </div>
                    )}
                    {drives.map((item) => (
                      <div
                        key={item.assessment_candidate_id}
                        className="box-border flex flex-col items-start p-[24px] gap-[16px] w-full max-w-full bg-[#F8FAFC] border border-[rgba(226,232,240,0.6)] rounded-[16px] justify-between transition-all hover:shadow-md hover:border-slate-300"
                      >
                        <div className="flex flex-row justify-between items-start p-0 w-full min-h-[82px]">
                          <div className="flex flex-col items-start p-0 gap-[4px] w-full max-w-full min-h-[82px]">
                            {/* Heading 3 */}
                            <div className="flex flex-col items-start p-0 w-full max-w-full h-[28px]">
                              <h3 className="font-bold text-[#0F172A] text-[18px] leading-[28px] h-[28px] flex items-center select-none truncate w-full">
                                {item.assessment?.title || 'Recruitment Drive'}
                              </h3>
                            </div>

                            {/* Description Container */}
                            {item.assessment?.description && (
                              <div className="flex flex-col items-start p-0 w-full max-w-[672px] min-h-[16px]">
                                <p className="font-normal text-[12px] leading-[16px] text-[#64748B] flex items-center select-none w-full">
                                  {item.assessment.description}
                                </p>
                              </div>
                            )}

                            {/* Badges Container */}
                            <div className="flex flex-wrap md:flex-row items-center pt-[8px] pb-0 px-0 gap-[16px] w-full max-w-full min-h-[30px]">
                              {/* Registered Badge */}
                              <div className="box-border flex flex-row items-center py-[2px] px-[8px] gap-[6px] w-auto h-[22px] bg-[#F1F5F9] border border-[rgba(226,232,240,0.5)] rounded-[6px]">
                                <Calendar className="w-[14px] h-[14px] text-[#94A3B8]" />
                                <span className="font-normal text-[12px] leading-[16px] text-[#64748B] flex items-center select-none h-[16px]">
                                  Registered: {item.registered_at ? formatDate(item.registered_at) : 'N/A'}
                                </span>
                              </div>

                              {/* Reg No Badge */}
                              <div className="box-border flex flex-row items-center py-[2px] px-[8px] gap-[6px] w-auto h-[22px] bg-[#F1F5F9] border border-[rgba(226,232,240,0.5)] rounded-[6px]">
                                <FileCheck className="w-[14px] h-[14px] text-[#94A3B8]" />
                                <span className="font-normal text-[12px] leading-[16px] text-[#64748B] flex items-center select-none h-[16px]">
                                  Reg No:
                                </span>
                                <code className="font-bold text-[11px] leading-[16px] text-[#334155] flex items-center select-none h-[16px]">
                                  {item.registration_number}
                                </code>
                              </div>

                              {/* Applied Role and Technology Badge */}
                              {(item.applied_designation || (item.applied_technologies && item.applied_technologies.length > 0)) && (
                                <div className="box-border flex flex-row items-center py-[2px] px-[8px] gap-[6px] w-auto h-[22px] bg-[#F1F5F9] border border-[rgba(226,232,240,0.5)] rounded-[6px]">
                                  <Briefcase className="w-[14px] h-[14px] text-[#94A3B8]" />
                                  <span className="font-normal text-[12px] leading-[16px] text-[#64748B] flex items-center select-none h-[16px]">
                                    Role: <span className="font-bold text-[#334155] ml-1">
                                      {item.applied_designation || ''}
                                      {item.applied_technologies && item.applied_technologies.length > 0 && ` (${item.applied_technologies.join(', ')})`}
                                    </span>
                                  </span>
                                </div>
                              )}

                              {/* Status Badge — hidden when exam entry is allowed */}
                              {item.status?.allow_exam_entry !== 1 && (
                                <div className="box-border flex flex-row items-center py-[2px] px-[8px] w-auto h-[22px] bg-[#FFF7ED] border border-[#FED7AA] rounded-[6px]">
                                  <span className="font-bold text-[11px] leading-[16px] text-[#C2410C] flex items-center select-none h-[16px] truncate">
                                    {item.status?.display_label || 'Eligible / Approved to Test'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Margin Container */}
                        <div className="flex flex-col items-start pt-[8px] pb-0 px-0 w-full">
                          {/* HorizontalBorder */}
                          <div className="box-border flex flex-col items-start pt-[16px] pb-0 px-0 gap-[12px] w-full border-t border-[rgba(226,232,240,0.6)]">
                            {/* Heading 4 */}
                            <div className="flex flex-col items-start p-0 w-full h-[17px]">
                              <h4 className="w-full h-[17px] font-bold text-[11px] leading-[16px] tracking-[0.55px] uppercase text-[#94A3B8] flex items-center select-none">
                                ASSIGNED QUESTION PAPERS
                              </h4>
                            </div>

                            {(!item.candidatePapers || item.candidatePapers.length === 0) ? (
                              <p className="text-xs text-slate-400 italic">Your question paper will appear here once it's assigned by the admin team. No action needed for now.</p>
                            ) : (
                              <div className="grid grid-cols-1 gap-3 w-full">
                                {item.candidatePapers.map((cp) => (
                                  <PaperRow
                                    key={cp.candidate_paper_id}
                                    cp={cp}
                                    cameraAuthorized={cameraAuthorized}
                                    cameraHardwareAvailable={cameraHardwareAvailable}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Change Password */}
            {activeTab === 'password' && (
              <div className="space-y-6">
                <div className="border-b border-[#F1F5F9] pb-4 w-full">
                  <h2 className="text-xl font-bold text-slate-900 w-full h-[28px] overflow-hidden truncate">Change Password</h2>
                  <p className="font-normal text-[14px] leading-[20px] text-[#64748B] w-full h-[20px] overflow-hidden truncate mt-1">Keep your account secure by updating your credentials regularly.</p>
                </div>

                {errorMessage && (
                  <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm mb-6">
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md" noValidate>
                  <div className="space-y-1.5">
                    <label htmlFor="oldPassword" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Old Password
                    </label>
                    <TextInput
                      id="oldPassword"
                      name="oldPassword"
                      type="password"
                      value={passwordData.oldPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="Enter current password/token"
                      disabled={changePasswordLoading}
                      icon={Lock}
                      error={passwordErrors.oldPassword}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="newPassword" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                      New Password
                    </label>
                    <TextInput
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="At least 6 characters"
                      disabled={changePasswordLoading}
                      icon={Lock}
                      error={passwordErrors.newPassword}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="confirmPassword" className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Confirm New Password
                    </label>
                    <TextInput
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordInputChange}
                      placeholder="Re-enter new password"
                      disabled={changePasswordLoading}
                      icon={Lock}
                      error={passwordErrors.confirmPassword}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changePasswordLoading}
                    className="flex items-center justify-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-orange-500/10 disabled:opacity-50 disabled:pointer-events-none mt-6"
                  >
                    Change Password
                  </button>
                </form>
              </div>
            )}

            {/* Tab: Profile Info */}
            {activeTab === 'profile' && profile && (
              <div className="space-y-6">
                <div className="border-b border-[#F1F5F9] pb-4 w-full">
                  <h2 className="text-xl font-bold text-slate-900 w-full h-[28px] overflow-hidden truncate">Your Profile Info</h2>
                  <p className="font-normal text-[14px] leading-[20px] text-[#64748B] w-full h-[20px] overflow-hidden truncate mt-1">Review your login details and active token configuration.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">First Name</span>
                    <span className="font-bold text-slate-800 text-sm">{profile.first_name || 'N/A'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Middle Name</span>
                    <span className="font-bold text-slate-800 text-sm">{profile.middle_name || 'N/A'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Surname</span>
                    <span className="font-bold text-slate-800 text-sm">{profile.surname || 'N/A'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email</span>
                    <span className="font-bold text-slate-800 text-sm">{profile.email || 'N/A'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Mobile Number</span>
                    <span className="font-bold text-slate-800 text-sm">{profile.mobile_number || 'N/A'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Current Status</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200 mt-1">
                      <CheckCircle className="h-3 w-3" />
                      Active
                    </span>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {showLoader && <OverlayLoader message="Processing request..." />}

    </div>
  );
}
