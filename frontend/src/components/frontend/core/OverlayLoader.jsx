

import React from 'react';
import { Loader2 } from 'lucide-react';

export default function OverlayLoader({ message = 'Please wait...' }) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-all duration-300">
      <div className="bg-white px-8 py-6 rounded-2xl shadow-2xl flex flex-col items-center gap-3 border border-slate-100 max-w-[240px] text-center animate-in fade-in zoom-in-95 duration-200">
        <Loader2 className="h-10 w-10 text-orange-500 animate-spin" />
        <p className="text-xs font-bold text-slate-700 tracking-wider uppercase mt-1">{message}</p>
      </div>
    </div>
  );
}
