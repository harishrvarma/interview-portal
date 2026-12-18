import { useEffect } from "react";
import InfoTab from "./Form/InfoTab";
import Spinner from "@/components/backend/core/Spinner";
import FormActions from "@/components/backend/core/FormActions";
import { useTag } from "@/hooks/backend/tag/useTag";

export default function TagForm({
  recordId,
  isCreate,
  onClose,
  onSaveSuccess,
  onSuccess,
  tagHook: externalTagHook,
}) {
  const internalTagHook = useTag();
  const tagHook = externalTagHook || internalTagHook;

  const {
    formData,
    handleInputChange,
    formErrors,
    loading,
    submitting,
    statusOptions,
    fetchFormOptions,
    createTag,
    updateTag,
    fetchTag,
    resetForm,
  } = tagHook;

  useEffect(() => {
    fetchFormOptions();
    if (isCreate) {
      resetForm();
    } else if (recordId) {
      fetchTag(recordId);
    }
  }, [recordId, isCreate]);

  const handleSubmit = (e) => {
    const handleSaveDone = () => {
      if (onSuccess) onSuccess("save");
      if (onSaveSuccess) onSaveSuccess();
      if (onClose) onClose();
    };

    if (isCreate) {
      createTag(e, handleSaveDone);
    } else {
      updateTag(e, recordId, handleSaveDone);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        <InfoTab
          formData={formData}
          onChange={handleInputChange}
          formErrors={formErrors}
          isCreate={isCreate}
          statusOptions={statusOptions}
        />
      </div>

      <FormActions
        submitting={submitting}
        onCancel={onClose}
        showSaveAndContinue={false}
        saveLabel="Save"
      />
    </form>
  );
}
