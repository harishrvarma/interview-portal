
import React from 'react';
import { Lock } from 'lucide-react';
import { formatDate } from '@/utils/formatDate';

export default function ClosedState({ assessment }) {
  return (
    <div className="flex-1 flex items-center justify-center text-slate-800 p-4">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-150 bg-white p-10 shadow-xl overflow-hidden">
        {/* Decorative glowing background bubbles */}
        <div className="absolute -top-12 -right-12 h-32 w-32 bg-red-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-12 -left-12 h-32 w-32 bg-slate-500/5 rounded-full blur-3xl"></div>

        <div className="text-center font-sans">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-50 mb-6 border border-red-200 text-red-500 shadow-sm">
            <Lock className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 mb-3">{assessment.title}</h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-8 leading-relaxed">
            Registration for this assessment has closed. We are no longer accepting submissions.
          </p>
          <div className="rounded-2xl bg-slate-50 border border-slate-150 p-6 shadow-inner">
            <span className="text-xs font-bold text-red-600 uppercase tracking-widest block mb-1.5">Registration Closed On</span>
            <span className="text-sm sm:text-base font-bold text-slate-700">{formatDate(assessment.end_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
