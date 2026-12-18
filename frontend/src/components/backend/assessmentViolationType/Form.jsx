import { useEffect, useRef } from "react";
import { useAssessmentViolationType } from "@/hooks/backend/assessmentViolationType/useAssessmentViolationType";
import { useFlash } from "@/context/FlashContext";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function AssessmentViolationTypeForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { showFlash } = useFlash();
  const id = propId !== undefined ? propId : null;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);
  const saveModeRef = useRef("save");

  const {
    formData, formErrors, submitting, loading,
    statusOptions, serviceOptions,
    handleInputChange,
    fetchRecord, fetchFormOptions,
    createRecord, updateRecord,
  } = useAssessmentViolationType();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id) fetchRecord(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const handleSuccessCallback = (res) => {
      if (onSuccess) onSuccess("save", res);
      if (onClose) onClose();
    };
    if (isCreate) createRecord(e, handleSuccessCallback);
    else updateRecord(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="assessment_violation_type_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="assessment_violation_type"
              viewCode="assessment_violation_type_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                assessment_violation_type_info: {
                  is_activeOptions: statusOptions,
                  serviceOptions: serviceOptions
                }
              }}
            />
          </div>
          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => { if (onClose) onClose(); }}
            showSaveAndContinue={false}
          />
        </form>
      </div>
    </div>
  );
}
