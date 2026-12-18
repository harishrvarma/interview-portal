import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMenu } from "@/hooks/backend/menu/useMenu";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function MenuForm({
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
    parentOptions, typeOptions, statusOptions, currentMenu,
    handleInputChange,
    fetchMenu, fetchFormOptions,
    createMenu, updateMenu,
  } = useMenu();

  useEffect(() => {
    if (isCreate) fetchFormOptions(defaultParentId);
    else if (id)  fetchMenu(id);
  }, [id, isCreate, defaultParentId]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      showFlash("success", res?.message || "Menu item updated successfully.");
      if (onSuccess) {
        onSuccess(saveModeRef.current);
      }
      if (isSave) {
        if (onClose) onClose();
        else navigate("/admin/menus");
      } else {
        if (isCreate) {
          const newId = res?.data?.id || res?.data?.menu?.id || res?.data?.menu_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId) {
            if (onIdChange) onIdChange(encryptedId);
            else navigate(`/admin/menus/edit/${encryptedId}`);
          }
        }
      }
    };

    if (isCreate) createMenu(e, handleSuccessCallback);
    else          updateMenu(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  // Filter out the menu itself and its descendants from the parent list to prevent circular loop
  const filteredParentOptions = parentOptions.filter(opt => {
    if (!currentMenu) return true;
    const currentId = String(currentMenu.menu_id);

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
      {!onClose && <PageHeader title={isCreate ? "Add Menu" : "Edit Menu"} />}

      <div className={onClose ? "bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="menu_form" onSubmit={handleSubmit} noValidate className="">

          <div className={onClose ? "pb-6" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="menu"
              viewCode="menu_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              tabProps={{
                menu_info: { parentOptions: filteredParentOptions, typeOptions, statusOptions },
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
              else navigate("/admin/menus");
            }}
          />

        </form>
      </div>
    </div>
  );
}
