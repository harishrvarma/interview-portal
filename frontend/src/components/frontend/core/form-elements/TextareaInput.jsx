
import React from 'react';

export default function TextareaInput({
  name,
  value,
  onChange,
  placeholder = "",
  error,
  disabled,
  rows = 3,
  className = ""
}) {
  return (
    <div className="w-full">
      <textarea
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={`w-full rounded-lg border px-4 py-3 text-sm bg-white border-[#AAAAAA] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all ${
          error ? "border-red-500 focus:ring-red-500/40 focus:border-red-500" : ""
        } ${disabled ? "cursor-not-allowed opacity-60 bg-slate-50" : ""} ${className}`}
      />
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 font-semibold animate-fadeIn">
          <svg className="h-3.5 w-3.5 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
