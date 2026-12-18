/**
 * ProgressBar
 *
 * Props:
 *  value     {number}   – current progress 0–100
 *  max       {number}   – maximum value               (default: 100)
 *  color     {string}   – "orange" | "indigo" | "green" | "red" | "amber" (default: "orange")
 *  size      {string}   – "sm" | "md" | "lg"          (default: "md")
 *  label     {string}   – text label above the bar    (default: "")
 *  showValue {boolean}  – show percentage inside bar  (default: false)
 *  striped   {boolean}  – striped pattern on fill     (default: false)
 *  animated  {boolean}  – animate stripes (requires striped: true) (default: false)
 *  rounded   {boolean}  – fully rounded bar           (default: true)
 */
export default function ProgressBar({
  value = 0,
  max = 100,
  color = "orange",
  size = "md",
  label = "",
  showValue = false,
  striped = false,
  animated = false,
  rounded = true,
}) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const heights = {
    sm: "h-1.5",
    md: "h-3",
    lg: "h-5",
  };

  const colors = {
    orange: "bg-orange-500",
    indigo: "bg-indigo-500",
    green:  "bg-green-500",
    red:    "bg-red-500",
    amber:  "bg-amber-400",
  };

  const trackRound  = rounded ? "rounded-full" : "rounded";
  const fillRound   = rounded ? "rounded-full" : "rounded";
  const height      = heights[size] ?? heights.md;
  const fillColor   = colors[color] ?? colors.orange;

  const stripedClass  = striped  ? "bg-stripes" : "";
  const animatedClass = animated && striped ? "animate-stripes" : "";

  return (
    <div className="w-full">
      {label && (
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-gray-600">{label}</span>
          <span className="text-xs text-gray-400">{pct}%</span>
        </div>
      )}

      <div
        className={`w-full overflow-hidden bg-gray-200 ${trackRound} ${height}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          style={{ width: `${pct}%` }}
          className={`flex h-full items-center justify-center transition-all duration-500 ease-out
            ${fillColor} ${fillRound} ${stripedClass} ${animatedClass}
          `}
        >
          {showValue && size !== "sm" && pct > 10 && (
            <span className="text-xs font-semibold text-white leading-none">{pct}%</span>
          )}
        </div>
      </div>
    </div>
  );
}
