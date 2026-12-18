import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { combineDateTime, extractTime, formatTimeToAMPM } from "@/utils/dateTimeHelpers";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

const HOURLY_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hour24 = Math.floor(i / 2);
  const minutes = i % 2 === 0 ? "00" : "30";
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const label = `${String(hour12).padStart(2, "0")}:${minutes} ${period}`;
  const value = `${String(hour24).padStart(2, "0")}:${minutes}`;
  return { label, value };
});

export default function DateTimeRangeInput({
  startName,
  endName,
  startValue,
  endValue,
  onChange,
  startError,
  endError,
  disabled = false,
  limitHours = false,
}) {
  const defaultStartTime = limitHours ? "09:00" : "00:00";
  const defaultEndTime = limitHours ? "21:00" : "23:59";

  const startDate = startValue ? new Date(startValue) : null;
  const endDate = endValue ? new Date(endValue) : null;

  const startTime = startValue ? extractTime(startValue) : defaultStartTime;
  const endTime = endValue ? extractTime(endValue) : defaultEndTime;

  const handleRangeChange = ([start, end]) => {
    const startStr = start ? combineDateTime(start, startTime) : "";
    const endStr = end ? combineDateTime(end, endTime) : "";

    onChange({ target: { name: startName, value: startStr } });
    onChange({ target: { name: endName, value: endStr } });
  };

  const handleStartTimeChange = (e) => {
    const newTime = e.target.value;
    if (startDate) {
      const startStr = combineDateTime(startDate, newTime);
      onChange({ target: { name: startName, value: startStr } });
    }
  };

  const handleEndTimeChange = (e) => {
    const newTime = e.target.value;
    if (endDate) {
      const endStr = combineDateTime(endDate, newTime);
      onChange({ target: { name: endName, value: endStr } });
    }
  };

  const getOptionsWithCustom = (timeValue) => {
    let baseOptions = HOURLY_OPTIONS;
    if (limitHours) {
      baseOptions = HOURLY_OPTIONS.filter((opt) => opt.value >= "09:00" && opt.value <= "21:00");
    }
    const exists = baseOptions.some((opt) => opt.value === timeValue);
    if (exists || !timeValue) return baseOptions;

    const customOpt = {
      label: formatTimeToAMPM(timeValue),
      value: timeValue,
    };
    return [...baseOptions, customOpt].sort((a, b) => a.value.localeCompare(b.value));
  };

  const startOptions = getOptionsWithCustom(startTime);
  const endOptions = getOptionsWithCustom(endTime);

  const hasError = !!(startError || endError);

  return (
    <div className="w-full space-y-2">
      <div
        className={`flex items-center rounded-md border bg-white focus-within:ring-2 ${
          hasError
            ? "border-red-400 focus-within:ring-red-400 focus-within:border-red-400"
            : "border-gray-300 focus-within:ring-indigo-400 focus-within:border-indigo-400"
        } ${disabled ? "bg-gray-100 opacity-60 cursor-not-allowed" : ""}`}
      >
        <DatePicker
          selectsRange
          startDate={startDate}
          endDate={endDate}
          onChange={handleRangeChange}
          isClearable
          dateFormat="dd/MM/yyyy"
          placeholderText="Select date range"
          disabled={disabled}
          className="w-full border-0 focus:ring-0 px-3 py-2 text-sm bg-transparent outline-none cursor-pointer disabled:cursor-not-allowed"
        />
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <SelectInput
            name={startName + "_time"}
            value={startTime}
            onChange={handleStartTimeChange}
            options={startOptions}
            showAll={false}
            showSearch={false}
            disabled={disabled || !startValue}
            placeholder="Start time"
          />
        </div>
        <div className="flex-1">
          <SelectInput
            name={endName + "_time"}
            value={endTime}
            onChange={handleEndTimeChange}
            options={endOptions}
            showAll={false}
            showSearch={false}
            disabled={disabled || !endValue}
            placeholder="End time"
          />
        </div>
      </div>

      {startError && <p className="mt-1 text-xs text-red-500">{startError}</p>}
      {endError && endError !== startError && <p className="mt-1 text-xs text-red-500">{endError}</p>}
    </div>
  );
}
