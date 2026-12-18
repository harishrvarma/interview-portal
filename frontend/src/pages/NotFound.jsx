import React from 'react';
import Footer from '@/components/frontend/core/Footer';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#EEEEEE] text-slate-800 flex flex-col font-sans">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center relative">

        <div className="relative z-10 space-y-4 max-w-md">
          <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-blue-500 animate-pulse">
            404
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Page Not Found</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The page you are looking for does not exist or has been moved. Please check the URL and try again.
          </p>
          <div className="pt-4">
            <a 
              href="/" 
              className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 text-sm font-bold shadow-lg transition-all"
            >
              Go to Dashboard
            </a>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
