import { useEffect, useRef } from "react";
import { useDesignation } from "@/hooks/backend/candidate/designation/useDesignation";
import { useFlash } from "@/context/FlashContext";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function DesignationForm({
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
    technicalOptions,
    handleInputChange,
    fetchDesignation, fetchFormOptions,
    createDesignation, updateDesignation,
  } = useDesignation();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchDesignation(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      if (onSuccess) {
        onSuccess(saveModeRef.current, res);
      }
      if (isSave) {
        if (onClose) onClose();
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.designation?.designation_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId && onIdChange) {
            onIdChange(encryptedId);
          }
        }
      }
    };

    if (isCreate) createDesignation(e, handleSuccessCallback);
    else          updateDesignation(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="designation_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="designation"
              viewCode="designation_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                designation_info: {
                  technicalOptions
                }
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => {
              if (onClose) onClose();
            }}
            showSaveAndContinue={false}
          />
        </form>
      </div>
    </div>
  );
}
