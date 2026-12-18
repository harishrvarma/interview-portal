import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function TextInput({ name, value, onChange, onKeyDown, placeholder = "", type = "text", error, disabled, readOnly, className: inputClassName, max, min, step, ...props }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType  = isPassword ? (showPassword ? "text" : "password") : type;
  const hasCustomClass = !!inputClassName;

  return (
    <div className="w-full">
      <div className="relative">
        <input
          type={inputType}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          max={max}
          min={min}
          step={step}
          {...props}
          className={`w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
            isPassword ? "pr-9" : ""
          } ${
            error
              ? "border-red-400 focus:ring-red-400"
              : hasCustomClass ? "" : "border-gray-300 focus:ring-indigo-400"
          } ${disabled || readOnly ? "cursor-not-allowed bg-gray-100 opacity-60" : (inputClassName && inputClassName.includes("bg-") ? "" : "bg-white")} ${inputClassName ?? ""}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400 hover:text-gray-600"
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
