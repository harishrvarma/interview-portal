import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAdminResource } from "@/hooks/backend/adminResource/useAdminResource";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function AdminResourceForm({
  isCreate: propIsCreate,
  id: propId,
  defaultParentId,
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
    parentOptions, statusOptions, currentResource,
    handleInputChange,
    fetchAdminResource, fetchFormOptions,
    createAdminResource, updateAdminResource,
  } = useAdminResource();

  useEffect(() => {
    if (isCreate) fetchFormOptions(defaultParentId);
    else if (id)  fetchAdminResource(id);
  }, [id, isCreate, defaultParentId]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Admin resource permission updated successfully.");
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate("/admin/resources");
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.resource?.id || res?.data?.resource_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/resources/edit/${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createAdminResource(e, handleSuccessCallback);
    else          updateAdminResource(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  // Filter out the resource itself and its descendants from the parent list to prevent circular loop
  const filteredParentOptions = parentOptions.filter(opt => {
    if (!currentResource) return true;
    const currentId = String(currentResource.resource_id);

    // Cannot select itself
    if (String(opt.value) === currentId) return false;

    // Cannot select any descendant
    if (opt.path_ids) {
      const pathSegments = opt.path_ids.split('/');
      if (pathSegments.includes(currentId)) return false;
    }
    return true;
  });

  return (
    <div className="">
      {submitting && <Spinner fullScreen={true} />}
      {!onClose && <PageHeader title={isCreate ? "Add Resource" : "Edit Resource"} />}

      <div className={onClose ? "bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="admin_resource_form" onSubmit={handleSubmit} noValidate className="">

          <div className={onClose ? "pb-6" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="admin_resource"
              viewCode="admin_resource_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                admin_resource_info: { parentOptions: filteredParentOptions, statusOptions },
              }}
            />
          </div>

          <FormActions
            className={onClose ? "mt-6 px-6 py-4 bg-gray-50 border-t -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            showSaveAndContinue={false}
            onCancel={() => {
              if (onClose) onClose();
              else navigate("/admin/resources");
            }}
          />

        </form>
      </div>
    </div>
  );
}
