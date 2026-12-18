export default function Tooltip({ label, children, align = "center" }) {
  const alignClasses = {
    center: "left-1/2 -translate-x-1/2",
    right: "right-0",
    left: "left-0"
  };

  return (
    <div className="relative inline-flex group">
      {children}
      <span className={`pointer-events-none absolute bottom-full mb-2 whitespace-nowrap rounded bg-gray-800 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 z-50 ${alignClasses[align] || alignClasses.center}`}>
        {label}
      </span>
    </div>
  );
}
