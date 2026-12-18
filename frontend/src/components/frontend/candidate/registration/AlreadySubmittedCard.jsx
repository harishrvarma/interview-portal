import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function AlreadySubmittedCard({ registrationNumber, onBack }) {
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
    <div className="w-full flex-grow flex flex-col justify-center items-center font-sans px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-slate-100 rounded-3xl shadow-2xl p-8 sm:p-10 text-center text-slate-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-400 via-teal-400 to-blue-500"></div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 mb-5 border border-emerald-200 text-emerald-600">
          <Check className="h-8 w-8" />
        </div>

        <h2 className="text-xl font-extrabold text-slate-900 mb-2">Application Already Submitted</h2>
        <p className="text-sm text-slate-500 leading-relaxed mb-5">
          It looks like you have already completed your registration. No further changes are allowed after submission.
        </p>

        {registrationNumber && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl px-5 py-4 mb-5">
            <p className="text-xs text-orange-600 font-medium mb-1">Your Registration Number</p>
            <div className="flex items-center justify-center gap-2">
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
          </div>
        )}

        <p className="text-xs text-slate-400 mb-6">
          Please keep this number for future reference. You will be contacted with further assessment details.
        </p>

        <a
          href="/login"
          className="inline-flex items-center justify-center w-full mb-3 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-xl transition-colors shadow-md shadow-orange-500/20"
        >
          Go to Candidate Portal
        </a>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-sm font-bold transition-colors"
          >
            Back to Home
          </button>
        )}
      </div>
    </div>
  );
}
