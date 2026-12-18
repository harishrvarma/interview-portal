import React from 'react';

export default function HierarchicalSelectInput({
  name,
  value,
  onChange,
  groups = [],
  options = [],
  placeholder = "Select...",
  error,
  disabled,
  className = ""
}) {
  const currentValue = value ?? "";

  return (
    <div className="w-full">
      <div className="relative">
        <select
          name={name}
          value={currentValue}
          onChange={onChange}
          disabled={disabled}
          className={`w-full appearance-none rounded-lg border px-4 py-3 pr-10 text-sm bg-white border-[#AAAAAA] text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all ${
            error ? "border-red-500 focus:ring-red-500/40 focus:border-red-500" : ""
          } ${disabled ? "cursor-not-allowed opacity-60 bg-slate-50" : "cursor-pointer"} ${className}`}
        >
          <option value="" disabled>{placeholder}</option>
          {groups && groups.length > 0 ? (
            groups.map((group, gIdx) => (
              <optgroup key={gIdx} label={group.label} className="font-bold text-slate-900 bg-slate-100/80">
                {group.options.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-white text-slate-800 font-normal pl-4">
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))
          ) : (
            options.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-white text-slate-800">
                {opt.label}
              </option>
            ))
          )}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
          <svg className="h-4 w-4 text-[#666666]" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
      </div>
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
