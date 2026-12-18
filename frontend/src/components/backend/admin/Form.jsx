import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAdmin } from "@/hooks/backend/admin/useAdmin";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function AdminForm({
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
    roles, statusOptions,
    handleInputChange,
    fetchAdmin, fetchFormOptions,
    createAdmin, updateAdmin,
  } = useAdmin();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchAdmin(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Admin user record updated successfully.");
      if (onSuccess) {
        onSuccess("save");
      }
      if (onClose) onClose();
      else navigate("/admin/admins");
    };

    if (isCreate) createAdmin(e, handleSuccessCallback);
    else          updateAdmin(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? "Add Admin" : "Edit Admin"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="admin_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>

          <div className={onClose ? "flex-1 overflow-y-auto min-h-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="admin"
              viewCode="admin_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                admin_info: { roles, statusOptions },
                password:   {},
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => {
              if (onClose) onClose();
              else navigate("/admin/admins");
            }}
            showSaveAndContinue={false}
          />

        </form>
      </div>
    </div>
  );
}
