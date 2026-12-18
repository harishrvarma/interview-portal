export default function TextareaInput({
  name,
  value = "",
  onChange,
  placeholder = "",
  rows = 4,
  maxLength,
  showCount = false,
  disabled = false,
  resize = "y",
  error = "",
}) {
  const resizeClass = { none: "resize-none", y: "resize-y", x: "resize-x", both: "resize" }[resize] ?? "resize-y";

  return (
    <div className="w-full">
      <textarea
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        className={`w-full rounded border px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${resizeClass} ${
          error ? "border-red-400 focus:ring-red-400" : "border-gray-300"
        } ${disabled ? "cursor-not-allowed bg-gray-50 opacity-60" : "bg-white"}`}
      />
      {(showCount || error) && (
        <div className="mt-1 flex items-center justify-between">
          {error ? <p className="text-xs text-red-500">{error}</p> : <span />}
          {showCount && maxLength && (
            <p className="text-xs text-gray-400 ml-auto">{(value ?? "").length} / {maxLength}</p>
          )}
        </div>
      )}
    </div>
  );
}
