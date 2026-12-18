export default function NumberRangeInput({ name, value = "", options = [], onChange, error }) {
  return (
    <div className="w-full">
      <select
        name={name}
        value={value}
        onChange={onChange}
        className={`w-full rounded border px-2 py-1.5 text-sm focus:outline-none ${
          error ? "border-red-400" : "border-gray-300 focus:border-indigo-400"
        }`}
      >
        <option value="">All</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
