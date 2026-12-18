import { GripVertical } from "lucide-react";
import TextInput from "@/components/backend/core/form-elements/TextInput";

export default function ConfigFieldOptionsTab({
  formData,
  formErrors,
  addFieldOption,
  removeFieldOption,
  handleOptionChange,
  reorderFieldOptions
}) {
  const handleDragStart = (e, index) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    const sourceIndex = parseInt(e.dataTransfer.getData("text/plain"));
    if (isNaN(sourceIndex) || sourceIndex === targetIndex) return;

    const nextOptions = [...formData.options];
    const [movedItem] = nextOptions.splice(sourceIndex, 1);
    nextOptions.splice(targetIndex, 0, movedItem);

    // Update positions sequentially
    const updatedOptions = nextOptions.map((opt, idx) => ({
      ...opt,
      position: String(idx + 1.0)
    }));

    reorderFieldOptions(updatedOptions);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div>
          <h4 className="text-sm font-bold text-gray-800">Dynamic Option Choices</h4>
          <p className="text-xs text-gray-400">Add options for selection choices. Drag rows to sort options.</p>
        </div>
        <button
          type="button"
          onClick={addFieldOption}
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-500 hover:underline transition"
        >
          + Add Option
        </button>
      </div>

      {formErrors.options && (
        <p className="text-xs text-red-500 bg-red-50 p-2 rounded">{formErrors.options}</p>
      )}

      {formData.options.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-200 rounded-lg text-sm text-gray-400">
          No options added. Click "+ Add Option" to populate.
        </div>
      ) : (
        <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
          {formData.options.map((opt, index) => {
            const rowError = formErrors.optionItems?.[index];
            return (
              <div
                key={index}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, index)}
                className="flex gap-2 items-center bg-gray-50/50 p-2 rounded-lg border border-gray-100 transition hover:bg-gray-50"
              >
                {/* Drag Handle */}
                <div className="cursor-grab active:cursor-grabbing text-gray-400 p-1 hover:text-gray-600 transition flex-shrink-0">
                  <GripVertical size={16} />
                </div>

                <div className="flex-1 space-y-1">
                  <TextInput
                    name={`opt-label-${index}`}
                    value={opt.label}
                    onChange={(e) => handleOptionChange(index, "label", e.target.value)}
                    placeholder="Option Label"
                    error={rowError?.label}
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <TextInput
                    name={`opt-val-${index}`}
                    value={opt.value}
                    onChange={(e) => handleOptionChange(index, "value", e.target.value)}
                    placeholder="Option Value"
                    error={rowError?.value}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeFieldOption(index)}
                  className="p-2 text-gray-400 hover:text-red-500 rounded hover:bg-gray-100 transition flex-shrink-0"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
