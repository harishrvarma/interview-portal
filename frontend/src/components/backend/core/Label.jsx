const sizeClasses = {
  xs: "text-xs",
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

export default function Label({ htmlFor, children, className = "", size = "sm", bold = false }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1.5 block text-gray-600 ${sizeClasses[size]} ${bold ? "font-semibold" : "font-medium"} ${className}`.trim()}
    >
      {children}
    </label>
  );
}
