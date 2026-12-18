
import React from 'react';
import logo from '@/assets/frontend/logo-1.svg';

export default function Footer() {
  return (
    <footer className="w-full h-[108px] relative bg-transparent mt-auto flex-shrink-0">
      <img
        src={logo}
        alt="Logo"
        style={{
          position: 'absolute',
          width: '200px',
          height: '60px',
          left: 'calc(50% - 100px)',
          bottom: '24px'
        }}
        className="object-contain animate-fadeIn"
      />
    </footer>
  );
}
