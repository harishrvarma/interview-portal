import { useEffect, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useColumn } from "@/hooks/backend/entity/column/useColumn";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function ColumnForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { columnId: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate    = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : (routeId || searchParams.get("cid"));
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);

  const saveModeRef = useRef("save");

  const {
    formData, formErrors, submitting, loading,
    groupOptions, entityOptions,
    handleInputChange,
    fetchColumn, fetchFormOptions, fetchGroupOptions,
    createColumn, updateColumn,
  } = useColumn();

  useEffect(() => {
    if (isCreate) {
      const entId = searchParams.get("entity_id");
      fetchFormOptions(entId);
    }
    else if (id)  fetchColumn(id);
  }, [id, isCreate, searchParams]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Entity column updated successfully.");
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate("/admin/columns");
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.column?.id || res?.data?.column_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/columns/edit?cid=${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createColumn(e, handleSuccessCallback);
    else          updateColumn(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? "Add Column" : "Edit Column"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="column_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="column"
              viewCode="column_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                column_info: { groupOptions, entityOptions, fetchGroupOptions },
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => {
              if (onClose) onClose();
              else navigate("/admin/columns");
            }}
            showSaveAndContinue={false}
          />
        </form>
      </div>
    </div>
  );
}
