import { useEffect, useRef } from "react";
import { useCategory } from "@/hooks/backend/category/useCategory";
import { useFlash } from "@/context/FlashContext";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function CategoryForm({
  isCreate: propIsCreate,
  id: propId,
  defaultParentId,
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
    handleInputChange,
    fetchCategory, fetchFormOptions,
    parentCategories, currentCategory,
    createCategory, updateCategory
  } = useCategory();

  useEffect(() => {
    if (isCreate) fetchFormOptions(defaultParentId);
    else if (id)  fetchCategory(id);
  }, [id, isCreate, defaultParentId]);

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
          const newId = res?.data?.id || res?.data?.category?.category_id;
          const encryptedId = newId ? encryptValue(String(newId)) : null;
          if (encryptedId && onIdChange) {
            onIdChange(encryptedId);
          }
        }
      }
    };

    if (isCreate) createCategory(e, handleSuccessCallback);
    else          updateCategory(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  // Filter out the category itself and its descendants from the parent category list to prevent circular reference loop
  const filteredParentCategories = parentCategories.filter(opt => {
    if (!currentCategory) return true;
    const currentId = String(currentCategory.category_id);
    
    // Cannot select itself
    if (String(opt.value) === currentId) return false;

    // Cannot select any descendant (child, grandchild, etc.)
    if (opt.path_ids) {
      const pathSegments = opt.path_ids.split('/');
      if (pathSegments.includes(currentId)) return false;
    }
    return true;
  });

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      <div className={onClose ? "flex-grow flex flex-col min-h-0 rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="category_form" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow overflow-y-auto min-h-0 px-6 py-6" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="category"
              viewCode="category_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
              tabProps={{
                category_info: {
                  filteredParentCategories
                }
              }}
            />
          </div>

          <FormActions
            className={onClose ? "flex-shrink-0 px-6 py-4 bg-gray-50 border-t" : ""}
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

