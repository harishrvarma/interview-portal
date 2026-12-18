import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useColumnGroup } from "@/hooks/backend/entity/columnGroup/useColumnGroup";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import FormActions from "@/components/backend/core/FormActions";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import { encryptValue } from "@/utils/crypto";
import { Plus } from "lucide-react";

export default function ColumnGroupForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange,
  defaultEntityId
}) {
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showFlash } = useFlash();

  const [internalId, setInternalId] = useState(
    propId !== undefined ? propId : (routeId || searchParams.get("gid"))
  );
  const [internalIsCreate, setInternalIsCreate] = useState(
    propIsCreate !== undefined ? propIsCreate : (internalId ? false : true)
  );

  useEffect(() => {
    const resolvedId = propId !== undefined ? propId : (routeId || searchParams.get("gid"));
    setInternalId(resolvedId);
    setInternalIsCreate(propIsCreate !== undefined ? propIsCreate : (resolvedId ? false : true));
  }, [propId, routeId, searchParams.toString(), propIsCreate]);

  const id = internalId;
  const isCreate = internalIsCreate;

  const [currentEntityId, setCurrentEntityId] = useState(null);
  const saveModeRef = useRef("save");
  const pendingEntityIdRef = useRef(null);

  const {
    formData, formErrors, submitting, loading,
    entityOptions,
    handleInputChange,
    fetchGroup, fetchFormOptions,
    createGroup, updateGroup,
  } = useColumnGroup();

  useEffect(() => {
    if (isCreate) {
      const entId = defaultEntityId ?? pendingEntityIdRef.current ?? searchParams.get("entity_id");
      pendingEntityIdRef.current = null;
      fetchFormOptions(entId);
    } else if (id) {
      fetchGroup(id);
    }
  }, [id, isCreate, defaultEntityId]);

  useEffect(() => {
    if (formData.entity_id) {
      setCurrentEntityId(parseInt(formData.entity_id));
    }
  }, [formData.entity_id]);

  const handleSubmit = (e) => {
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Column group updated successfully.");
      if (onSuccess) onSuccess("save");
      if (onClose) onClose();
      else navigate("/admin/column-groups");
    };

    if (isCreate) createGroup(e, handleSuccessCallback);
    else updateGroup(e, id, handleSuccessCallback);
  };

  const handleAddNew = () => {
    pendingEntityIdRef.current = currentEntityId;
    setInternalId(null);
    setInternalIsCreate(true);
    if (!onClose) navigate("/admin/column-groups/add");
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && (
        <PageHeader title={isCreate ? "Add Column Group" : "Edit Column Group"} />
      )}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="column_group_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="column_group"
              viewCode="column_group_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                column_group_info: { entityOptions }
              }}
            />
          </div>

          <div className={`flex items-center justify-between ${onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : "border-t border-gray-200 px-6 pb-6 pt-4 mt-6"}`}>
            <FormActions
              className="p-0 border-0"
              submitting={submitting}
              saveModeRef={saveModeRef}
              onCancel={() => {
                if (onClose) onClose();
                else navigate("/admin/column-groups");
              }}
              showSaveAndContinue={false}
            />

            {!isCreate && (
              <button
                type="button"
                onClick={handleAddNew}
                className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-600 shadow-sm hover:bg-indigo-50 hover:border-indigo-400 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add New
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
