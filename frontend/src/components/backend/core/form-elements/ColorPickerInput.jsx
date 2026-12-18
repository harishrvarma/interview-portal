import { useState, useEffect } from "react";

export default function ColorPickerInput({ name, value, onChange, error, disabled, readOnly }) {
  const [internalColor, setInternalColor] = useState(value || "#ffffff");

  useEffect(() => {
    if (value) {
      setInternalColor(value);
    }
  }, [value]);

  const handleColorChange = (e) => {
    const newVal = e.target.value;
    setInternalColor(newVal);
    if (onChange) {
      onChange({
        target: {
          name,
          value: newVal
        }
      });
    }
  };

  const handleTextChange = (newVal) => {
    setInternalColor(newVal);
    if (onChange) {
      onChange({
        target: {
          name,
          value: newVal
        }
      });
    }
  };

  return (
    <div className="w-full">
      <div className="flex items-center space-x-2">
        <div className="relative w-10 h-10 rounded-md border border-gray-300 overflow-hidden flex-shrink-0 cursor-pointer shadow-sm">
          <input
            type="color"
            value={internalColor}
            onChange={handleColorChange}
            disabled={disabled || readOnly}
            className="absolute inset-0 w-full h-full p-0 border-0 cursor-pointer"
            style={{
              padding: 0,
              margin: 0,
              width: '150%',
              height: '150%',
              transform: 'translate(-15%, -15%)',
              background: 'none'
            }}
          />
        </div>
        <div className="relative flex-grow">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 text-sm">#</span>
          <input
            type="text"
            name={name}
            value={value ? value.replace("#", "") : ""}
            onChange={(e) => {
              const val = e.target.value;
              // Clean up the text input to hex range
              const hexVal = val.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
              handleTextChange(hexVal ? `#${hexVal}` : "");
            }}
            disabled={disabled}
            readOnly={readOnly}
            placeholder="FFFFFF"
            className={`w-full rounded-md border pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 ${
              error
                ? "border-red-400 focus:ring-red-400"
                : "border-gray-300 focus:ring-indigo-400"
            } ${disabled || readOnly ? "cursor-not-allowed bg-gray-100 opacity-60" : "bg-white"}`}
          />
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
