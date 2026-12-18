import { useEffect, useRef, useState } from "react";
import { GripVertical, Trash2, Plus } from "lucide-react";
import { useFlash } from "@/context/FlashContext";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";
import RichTextEditor from "@/components/backend/core/form-elements/RichTextEditor";
import { callApi } from "@/lib/api";

export default function QuestionOptionsTab({
  formData = {},
  typeOptions = [],
  questionOptions = [],
  setQuestionOptions,
  saveQuestionOptions,
  submitting,
  recordId,
  onCancel,
  initialOptions,
  setInitialOptions,
  isOptionsDirty,
  isLayer = false
}) {
  const { showFlash } = useFlash();
  const selectedType = typeOptions.find(t => String(t.value) === String(formData.question_type_id));
  const typeCode = selectedType?.code || "MCQ_SINGLE";
  const maxOptionsAllowed = selectedType?.max_options_allowed ?? null;
  const isMaxReached = maxOptionsAllowed !== null && questionOptions.length >= maxOptionsAllowed;

  const fetchedRef = useRef(false);

  // Bootstrap empty options if they are empty for the type
  useEffect(() => {
    if (questionOptions.length === 0) {
      let bootstrapped = [];
      if (typeCode === "MCQ_SINGLE" || typeCode === "MCQ_MULTI") {
        bootstrapped = [
          { option_id: null, option_text: "", is_correct: 0, position: 1.0 },
          { option_id: null, option_text: "", is_correct: 0, position: 2.0 },
          { option_id: null, option_text: "", is_correct: 0, position: 3.0 },
          { option_id: null, option_text: "", is_correct: 0, position: 4.0 }
        ];
      } else if (typeCode === "ORDERING") {
        bootstrapped = [
          { option_id: null, option_text: "", is_correct: 1, position: 1.0 },
          { option_id: null, option_text: "", is_correct: 1, position: 2.0 }
        ];
      } else {
        // LONG_TEXT, CODING, SQL_QUERY
        bootstrapped = [
          { option_id: null, option_text: "", is_correct: 1, position: 1.0 }
        ];
      }
      setQuestionOptions(bootstrapped);
      if (setInitialOptions) {
        setInitialOptions(bootstrapped);
      }
    }
  }, [typeCode, questionOptions.length, setQuestionOptions, setInitialOptions]);

  const handleAddOption = () => {
    const newOptions = [
      ...questionOptions,
      {
        option_id: null,
        option_text: "",
        is_correct: (typeCode === "MCQ_SINGLE" || typeCode === "MCQ_MULTI") ? 0 : 1,
        position: questionOptions.length + 1.0
      }
    ];
    setQuestionOptions(newOptions);
  };

  const handleRemoveOption = (index) => {
    const newOptions = questionOptions.filter((_, idx) => idx !== index);
    const adjustedOptions = newOptions.map((opt, idx) => ({
      ...opt,
      position: idx + 1.0
    }));
    setQuestionOptions(adjustedOptions);
  };

  const handleOptionChange = (index, field, val) => {
    const newOptions = questionOptions.map((opt, idx) => {
      if (idx !== index) return opt;
      return { ...opt, [field]: val };
    });

    if (field === "is_correct" && val === 1 && typeCode === "MCQ_SINGLE") {
      // Clear correct status on other choices
      const clearedOptions = newOptions.map((opt, idx) => {
        if (idx === index) return opt;
        return { ...opt, is_correct: 0 };
      });
      setQuestionOptions(clearedOptions);
    } else {
      setQuestionOptions(newOptions);
    }
  };

  const [draggedIndex, setDraggedIndex] = useState(null);

  // Drag and drop sorting handlers
  const handleDragStart = (e, index) => {
    e.dataTransfer.setData("text/plain", index);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleDragOverRow = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const newOptions = [...questionOptions];
    const dragItem = newOptions[draggedIndex];
    newOptions.splice(draggedIndex, 1);
    newOptions.splice(targetIndex, 0, dragItem);

    // Reorder positions
    const adjustedOptions = newOptions.map((opt, idx) => ({
      ...opt,
      position: idx + 1.0
    }));
    setQuestionOptions(adjustedOptions);
    setDraggedIndex(targetIndex);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDraggedIndex(null);
  };

  const validateOptions = () => {
    if (typeCode === "MCQ_SINGLE" || typeCode === "MCQ_MULTI" || typeCode === "ORDERING") {
      for (let i = 0; i < questionOptions.length; i++) {
        const text = questionOptions[i].option_text;
        if (!text || !text.trim() || text === "<p><br></p>" || text === "<br>") {
          const msg = `Option ${String.fromCharCode(65 + i)} cannot be empty.`;
          showFlash("error", msg);
          return false;
        }
        if (text) {
          if (text.length > 16777215) {
            const msg = `Option ${String.fromCharCode(65 + i)} text is too large to be stored in the database. Please reduce the size of pasted images.`;
            showFlash("error", msg);
            return false;
          }
          const regex = /data:image\/[^;]+;base64,([A-Za-z0-9+/=\s]+)/g;
          let match;
          while ((match = regex.exec(text)) !== null) {
            const base64Data = match[1].replace(/\s/g, '');
            const sizeInBytes = Math.ceil(base64Data.length * 0.75);
            if (sizeInBytes > 2 * 1024 * 1024) {
              const msg = `Option ${String.fromCharCode(65 + i)} pasted image size (${Math.round(sizeInBytes / 1024)} KB) exceeds the limit of 2 MB.`;
              showFlash("error", msg);
              return false;
            }
          }
        }
      }
      if (typeCode === "MCQ_SINGLE" || typeCode === "MCQ_MULTI") {
        const hasCorrect = questionOptions.some(opt => parseInt(opt.is_correct) === 1);
        if (!hasCorrect) {
          showFlash("error", "Please select at least one correct option.");
          return false;
        }
      }
    } else if (typeCode === "LONG_TEXT" || typeCode === "CODING" || typeCode === "SQL_QUERY") {
      const text = questionOptions[0]?.option_text;
      if (!text || !text.trim()) {
        const label = typeCode === "CODING" ? "Reference Code" : typeCode === "SQL_QUERY" ? "Reference Query" : "Explanation / Answer";
        showFlash("error", `${label} cannot be empty.`);
        return false;
      }
      if (text && text.length > 16777215) {
        const label = typeCode === "CODING" ? "Reference Code" : typeCode === "SQL_QUERY" ? "Reference Query" : "Explanation / Answer";
        showFlash("error", `${label} is too large to be stored in the database.`);
        return false;
      }
    }
    return true;
  };

  // Submit options tab independently
  const handleSave = (e) => {
    if (validateOptions()) {
      saveQuestionOptions(e, recordId, questionOptions);
    }
  };

  const isMcq = typeCode === "MCQ_SINGLE" || typeCode === "MCQ_MULTI";
  const isOrdering = typeCode === "ORDERING";
  const isSolutionInput = typeCode === "LONG_TEXT" || typeCode === "CODING" || typeCode === "SQL_QUERY";

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "w-full"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 pb-6 min-h-0 space-y-6" : "w-full space-y-6"}>
        <div className="mb-6 rounded-md bg-blue-50 p-4 border border-blue-200">
          <p className="text-xs text-blue-700">
            Configure the choices or solutions for this question. Options are saved independently of the general info tab.
          </p>
        </div>

        {/* MCQ Choices Builder */}
        {isMcq && (
          <div className="w-full">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-700">Multiple Choice Options</h3>
              <button
                type="button"
                onClick={handleAddOption}
                disabled={isMaxReached}
                className="flex items-center gap-1 rounded bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={isMaxReached ? `Maximum of ${maxOptionsAllowed} options allowed` : "Add Option"}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Option
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm text-gray-500">
                <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-700 border-b border-gray-200">
                  <tr>
                    <th className="w-10 px-4 py-3"></th>
                    <th className="w-16 px-4 py-3 text-center">Label</th>
                    <th className="px-4 py-3">Option Text / Choice</th>
                    <th className="w-20 px-2 py-3 text-center">Answer</th>
                    <th className="w-12 px-2 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {questionOptions.map((opt, index) => {
                    const isDragging = index === draggedIndex;

                    return (
                      <tr
                        key={index}
                        onDragOver={(e) => handleDragOverRow(e, index)}
                        onDrop={handleDrop}
                        className={isDragging ? "bg-orange-50/60 opacity-60 transition-all" : "hover:bg-gray-50/50 transition-colors group"}
                      >
                        <td className="px-4 py-3 text-center text-gray-400 w-10">
                          <div
                            draggable
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragEnd={handleDragEnd}
                            className="cursor-grab active:cursor-grabbing inline-block p-1"
                          >
                            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600 transition-colors" />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-gray-655 w-16">
                          {String.fromCharCode(65 + index)}
                        </td>
                        <td className="px-4 py-3">
                          <RichTextEditor
                            name={`option_text_${index}`}
                            value={opt.option_text || ""}
                            onChange={(e) => handleOptionChange(index, "option_text", e.target.value)}
                            placeholder={`Enter Option ${String.fromCharCode(65 + index)}`}
                            uploadEndpoint="/questions/upload-option-image"
                            uploadFieldName="question_option_image"
                            questionCode={formData.question_code || ""}
                            minHeightClass="min-h-[100px]"
                            maxHeightClass="max-h-[220px]"
                          />
                        </td>
                        <td className="px-2 py-3 text-center w-20">
                          <div className="flex justify-center items-center">
                            {typeCode === "MCQ_SINGLE" ? (
                              <input
                                type="radio"
                                name="correct_option_radio"
                                checked={parseInt(opt.is_correct) === 1}
                                onChange={() => handleOptionChange(index, "is_correct", 1)}
                                className="h-4 w-4 text-orange-500 border-gray-300 focus:ring-orange-500"
                              />
                            ) : (
                              <input
                                type="checkbox"
                                checked={parseInt(opt.is_correct) === 1}
                                onChange={(e) => handleOptionChange(index, "is_correct", e.target.checked ? 1 : 0)}
                                className="h-4 w-4 text-orange-500 rounded border-gray-300 focus:ring-orange-500"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-3 text-center w-12">
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(index)}
                            className="rounded p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            disabled={questionOptions.length <= 2}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sequence Ordering Builder */}
        {isOrdering && (
          <div className="w-full">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-700">Ordering Sequence Items</h3>
                <p className="text-xs text-gray-400 mt-0.5">Drag and drop the rows to set the correct sequence order.</p>
              </div>
              <button
                type="button"
                onClick={handleAddOption}
                disabled={isMaxReached}
                className="flex items-center gap-1 rounded bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title={isMaxReached ? `Maximum of ${maxOptionsAllowed} sequence items allowed` : "Add Sequence Item"}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Sequence Item
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm text-gray-500">
                <tbody className="divide-y divide-gray-100">
                  {questionOptions.map((opt, index) => {
                    const isDragging = index === draggedIndex;

                    return (
                      <tr
                        key={index}
                        onDragOver={(e) => handleDragOverRow(e, index)}
                        onDrop={handleDrop}
                        className={isDragging ? "bg-orange-50/60 opacity-60 transition-all" : "hover:bg-gray-50/50 transition-colors group"}
                      >
                        <td className="w-10 px-4 py-3 text-center text-gray-400">
                          <div
                            draggable
                            onDragStart={(e) => handleDragStart(e, index)}
                            onDragEnd={handleDragEnd}
                            className="cursor-grab active:cursor-grabbing inline-block p-1"
                          >
                            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600 transition-colors" />
                          </div>
                        </td>
                        <td className="w-16 px-4 py-3 text-center font-bold text-gray-500">
                          Step {index + 1}
                        </td>
                        <td className="px-4 py-3">
                          <TextInput
                            name={`ordering_text_${index}`}
                            value={opt.option_text || ""}
                            onChange={(e) => handleOptionChange(index, "option_text", e.target.value)}
                            placeholder={`Enter sequence item ${index + 1}`}
                          />
                        </td>
                        <td className="w-16 px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(index)}
                            className="rounded p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            disabled={questionOptions.length <= 2}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Descriptive / SQL Query / Coding Solution Editor */}
        {isSolutionInput && (
          <div className="w-full space-y-4">
            <h3 className="text-sm font-semibold text-gray-700">
              {typeCode === "SQL_QUERY" ? "Model SQL Query Solution" : typeCode === "CODING" ? "Reference Source Code Solution" : "Model Descriptive Answer"}
            </h3>
            {questionOptions.map((opt, index) => (
              <div key={index} className="w-full">
                <TextareaInput
                  name={`solution_text`}
                  value={opt.option_text || ""}
                  onChange={(e) => handleOptionChange(index, "option_text", e.target.value)}
                  placeholder={
                    typeCode === "SQL_QUERY"
                      ? "SELECT * FROM users WHERE active = 1;"
                      : typeCode === "CODING"
                        ? "function solution() {\n  // write reference code here\n}"
                        : "Write reference explanation/answer here..."
                  }
                  rows={12}
                  className="font-mono"
                />
              </div>
            ))}
          </div>
        )}

      </div>

      <FormActions
        className={isLayer ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : "mt-8 border-t border-gray-100 pt-4"}
        submitting={submitting}
        onSave={(e) => {
          if (validateOptions()) {
            saveQuestionOptions(e, recordId, questionOptions, "save");
          }
        }}
        onSaveAndContinue={(e) => {
          if (validateOptions()) {
            saveQuestionOptions(e, recordId, questionOptions, "saveAndContinue");
          }
        }}
        onCancel={onCancel}
        showSaveAndContinue={true}
        saveLabel="Save"
        saveDisabled={false}
      />
    </div>
  );
}
