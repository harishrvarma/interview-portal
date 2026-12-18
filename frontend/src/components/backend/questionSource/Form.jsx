import { useEffect, useRef } from "react";
import { useQuestionSource } from "@/hooks/backend/questionSource/useQuestionSource";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";

export default function QuestionSourceForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const id = propId !== undefined ? propId : null;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);
  const saveModeRef = useRef("save");

  const {
    formData,
    formErrors,
    handleInputChange,
    loading,
    submitting,
    error,
    fetchFormOptions,
    fetchRecord,
    saveRecord
  } = useQuestionSource();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchRecord(id);
  }, [id, isCreate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await saveRecord(isCreate ? null : id);
    if (result && result.success) {
      if (onSuccess) onSuccess("save", result.message);
      if (onClose) onClose();
    }
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="question_source_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="question_source"
              viewCode="question_source_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                question_source_info: {
                  formData,
                  formErrors,
                  onChange: handleInputChange,
                  isCreate,
                  isLayer: !!onClose,
                  submitting,
                  saveModeRef,
                  onCancel: onClose,
                }
              }}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
