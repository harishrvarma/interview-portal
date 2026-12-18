
import React from 'react';
import { Info } from 'lucide-react';

export default function UnpublishedState({ assessment }) {
  return (
    <div className="flex-1 flex items-center justify-center text-slate-800 p-4">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-150 bg-white p-10 shadow-xl overflow-hidden">
        {/* Decorative glowing background bubbles */}
        <div className="absolute -top-12 -right-12 h-32 w-32 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-12 -left-12 h-32 w-32 bg-orange-500/5 rounded-full blur-3xl"></div>

        <div className="text-center font-sans">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 mb-6 border border-blue-200 text-blue-500 shadow-sm animate-pulse">
            <Info className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 mb-3">{assessment?.title || 'Candidate Registration'}</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
            {assessment?.college_name || 'Campus Recruitment Drive'}
          </p>
          <div className="rounded-[20px] bg-slate-50 border border-slate-200/80 p-5 shadow-sm text-left flex flex-row items-start gap-4">
            <p className="text-sm font-medium text-slate-700 leading-relaxed">
              Drive confirmed. Session not yet published — your access link will activate automatically once it's live.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
