import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useEntity } from "@/hooks/backend/entity/useEntity";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function EntityForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : routeId;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);

  const saveModeRef = useRef("save");

  const {
    formData, formErrors, submitting, loading,
    statusOptions,
    handleInputChange,
    fetchEntity, fetchFormOptions,
    createEntity, updateEntity,
  } = useEntity();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchEntity(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Entity configuration updated successfully.");
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate("/admin/entities");
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.entity?.id || res?.data?.entity_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/entities/edit/${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createEntity(e, handleSuccessCallback);
    else          updateEntity(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? "Add Entity" : "Edit Entity"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="entity_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="entity"
              viewCode="entity_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                entity_info: { statusOptions },
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => {
              if (onClose) onClose();
              else navigate("/admin/entities");
            }}
            showSaveAndContinue={false}
          />
        </form>
      </div>
    </div>
  );
}
