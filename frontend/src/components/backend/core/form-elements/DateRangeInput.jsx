import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

export default function DateRangeInput({ name, value = "", placeholder = "Select date range", onChange, error }) {
  const [startDate, endDate] = value
    ? value.split(",").map((d) => (d ? new Date(d) : null))
    : [null, null];

  const handleChange = ([start, end]) => {
    const fmt = (d) => d ? d.toISOString().slice(0, 10) : "";
    const combined = start || end ? `${fmt(start)},${fmt(end)}` : "";
    onChange({ target: { name, value: combined } });
  };

  return (
    <div className="w-full">
      <DatePicker
        selectsRange
        startDate={startDate}
        endDate={endDate}
        onChange={handleChange}
        isClearable
        placeholderText={placeholder}
        dateFormat="dd/MM/yyyy"
        className={`w-full rounded border px-2 py-1.5 text-sm focus:outline-none ${
          error ? "border-red-400" : "border-gray-300 focus:border-indigo-400"
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
