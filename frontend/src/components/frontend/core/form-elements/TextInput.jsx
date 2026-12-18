
import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function TextInput({
  name,
  value,
  onChange,
  placeholder = "",
  type = "text",
  error,
  disabled,
  readOnly,
  className = "",
  icon: Icon,
  focusColor = "indigo",
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="w-full">
      <div className="relative group">
        {Icon && (
          <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:${focusColor === "indigo" ? "text-indigo-500" : "text-orange-500"} transition-colors`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
        <input
          type={inputType}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          className={`w-full rounded-lg border py-3 text-sm bg-white border-[#AAAAAA] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 ${focusColor === "indigo"
              ? "focus:ring-indigo-500/20 focus:border-indigo-500"
              : "focus:ring-orange-500/20 focus:border-orange-500"
            } transition-all ${isPassword ? "pr-10" : "pr-4"
            } ${Icon ? "pl-10" : "pl-4"
            } ${error ? `border-red-500 focus:ring-red-500/20 focus:border-red-500` : ""
            } ${disabled || readOnly ? "cursor-not-allowed opacity-60 bg-slate-50" : ""} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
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

