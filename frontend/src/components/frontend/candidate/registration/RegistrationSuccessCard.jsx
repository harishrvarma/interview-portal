import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function RegistrationSuccessCard({ assessmentTitle, registrationNumber }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const copy = (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }).catch(() => fallback(text));
      } else {
        fallback(text);
      }
    };
    const fallback = (text) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      Object.assign(ta.style, { position: 'fixed', top: 0, left: 0, width: '2em', height: '2em', opacity: 0 });
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      try { document.execCommand('copy'); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
      document.body.removeChild(ta);
    };
    copy(registrationNumber);
  };

  return (
    <div className="w-full flex-grow py-12 px-4 sm:px-8 flex flex-col justify-start items-center font-sans">
      <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] bg-orange-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-xl bg-white border border-slate-100 rounded-3xl shadow-2xl p-8 sm:p-10 text-center text-slate-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-yellow-400 to-blue-600"></div>

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 mb-6 border border-emerald-200 text-emerald-600 shadow-sm">
          <Check className="h-10 w-10 animate-bounce" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">Registration Successful!</h1>
        <p className="text-sm text-slate-500 leading-relaxed mb-6">
          Thank you for registering for <span className="font-bold text-slate-800">{assessmentTitle || 'Campus Drive 2026'}</span>. Your application has been successfully submitted.
        </p>

        {registrationNumber && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl px-5 py-4 mb-6">
            <p className="text-xs text-orange-600 font-semibold mb-1">Your Registration Number is:</p>
            <div className="flex items-center justify-center gap-2 mb-2">
              <p className="text-xl font-extrabold text-orange-700 tracking-wider">{registrationNumber}</p>
              <button
                type="button"
                onClick={handleCopy}
                className={`p-1.5 rounded-lg border transition-colors ${copied ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-white text-slate-500 hover:bg-slate-100 border-slate-200'}`}
                title="Copy Registration Number"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="text-xs text-orange-500">Please save this number for future reference.</p>
          </div>
        )}

        <a
          href="/login"
          className="inline-flex items-center justify-center w-full px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition-colors shadow-md shadow-orange-500/20"
        >
          Go to Candidate Portal
        </a>
      </div>
    </div>
  );
}
