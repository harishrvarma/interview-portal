
import React from 'react';
import { Outlet } from 'react-router-dom';
import Footer from '@/components/frontend/core/Footer';

export default function FrontendLayout() {
  return (
    <div className="min-h-screen bg-[#EEEEEE] text-slate-800 flex flex-col">
      <div className="flex-1 flex flex-col w-full relative">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}
