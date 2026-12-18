const VARIANTS = {
  primary:   "bg-orange-500 text-white hover:bg-orange-600 border-transparent",
  secondary: "bg-white text-gray-700 border-gray-300 hover:bg-gray-50",
  danger:    "bg-red-600 text-white hover:bg-red-700 border-transparent",
  ghost:     "bg-transparent text-gray-500 border-gray-300 hover:bg-gray-50",
  info:      "bg-blue-500 text-white hover:bg-blue-600 border-transparent",
  warning:   "bg-amber-400 text-black hover:bg-amber-500 border-transparent",
  success:   "bg-green-600 text-white hover:bg-green-700 border-transparent",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-base",
};

/**
 * Button
 *
 * Props:
 *  variant   – "primary" | "secondary" | "danger" | "ghost"  (default: "primary")
 *  size      – "sm" | "md" | "lg"                            (default: "md")
 *  type      – html button type                              (default: "button")
 *  disabled  – boolean
 *  onClick   – click handler
 *  className – extra classes to merge
 *  children  – button content
 */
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
      className={`inline-flex items-center justify-center rounded border font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </button>
  );
}
