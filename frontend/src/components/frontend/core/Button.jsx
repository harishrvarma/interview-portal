
import React from 'react';

const VARIANTS = {
  primary:   "bg-orange-500 text-white hover:bg-orange-600 border-transparent focus:ring-orange-500/40",
  secondary: "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 focus:ring-slate-350/40",
  danger:    "bg-red-600 text-white hover:bg-red-700 border-transparent focus:ring-red-500/40",
  ghost:     "bg-transparent text-slate-500 border-transparent hover:bg-slate-100 hover:text-slate-700 focus:ring-slate-200/40",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
};

export default function Button({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  onClick,
  className = "",
  children,
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-lg border font-semibold transition-all focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </button>
  );
}
