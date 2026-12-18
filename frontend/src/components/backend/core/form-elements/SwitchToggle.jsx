export default function SwitchToggle({
  name,
  checked = false,
  onChange,
  size = "md",
  color = "orange",
  disabled = false,
  error,
}) {
  const sizes = {
    sm: { track: "h-4 w-7",  thumb: "h-3 w-3",     translate: "translate-x-3" },
    md: { track: "h-5 w-9",  thumb: "h-3.5 w-3.5", translate: "translate-x-4" },
    lg: { track: "h-6 w-11", thumb: "h-4.5 w-4.5", translate: "translate-x-5" },
  };

  const colors = {
    orange: "bg-orange-500",
    indigo: "bg-indigo-500",
    green:  "bg-green-500",
    red:    "bg-red-500",
  };

  const { track, thumb, translate } = sizes[size] ?? sizes.md;
  const activeColor = colors[color] ?? colors.orange;

  const handleChange = () => {
    onChange?.({ target: { name, value: !checked, checked: !checked } });
  };

  return (
    <div className="w-full">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={handleChange}
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-400
          ${track}
          ${checked ? activeColor : "bg-gray-300"}
          ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
        `}
      >
        <span
          className={`inline-block rounded-full bg-white shadow transition-transform duration-200
            ${thumb}
            ${checked ? translate : "translate-x-0.5"}
          `}
        />
      </button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
