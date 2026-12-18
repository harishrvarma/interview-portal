
import React from 'react';
import { Calendar } from 'lucide-react';
import { formatDate } from '@/utils/formatDate';

export default function FutureState({ assessment }) {
  return (
    <div className="flex-1 flex items-center justify-center text-slate-800 p-4">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-150 bg-white p-10 shadow-xl overflow-hidden">
        {/* Decorative glowing background bubbles */}
        <div className="absolute -top-12 -right-12 h-32 w-32 bg-orange-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-12 -left-12 h-32 w-32 bg-blue-500/5 rounded-full blur-3xl"></div>

        <div className="text-center font-sans">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-50 mb-6 border border-orange-200 text-orange-500 shadow-sm animate-pulse">
            <Calendar className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 mb-3">{assessment.title}</h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-8 leading-relaxed">
            {assessment.description || 'Welcome to the candidate registration page. Registration for this assessment is scheduled to open soon.'}
          </p>
          <div className="rounded-2xl bg-slate-50 border border-slate-150 p-6 shadow-inner">
            <span className="text-xs font-bold text-orange-600 uppercase tracking-widest block mb-1.5">Registration Opens On</span>
            <span className="text-sm sm:text-base font-bold text-slate-700">{formatDate(assessment.start_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
