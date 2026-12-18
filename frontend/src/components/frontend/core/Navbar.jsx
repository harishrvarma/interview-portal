
import React from 'react';
import logo from '@/assets/frontend/logo-1.svg';

export default function Navbar() {
  return (
    <nav className="bg-white shadow-md w-full relative z-50">
      <div className="flex w-full items-center justify-center px-6 py-3">
        <div className="flex items-center">
          <img src={logo} alt="Logo" className="h-[60px] w-auto object-contain" />
        </div>
      </div>
    </nav>
  );
}
