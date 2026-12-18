import Layer from "@/components/backend/core/Layer";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import Button from "@/components/backend/core/Button";
import Alert from "@/components/backend/core/Alert";
import { FlashProvider, useFlash } from "@/context/FlashContext";
import Icon from "@/components/backend/core/Icon";
import { Save, Trash2 } from "lucide-react";

function LayerFlashAlert() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;
  return (
    <div className="mb-4">
      <Alert
        key={flash.timestamp}
        type={flash.type}
        message={flash.message}
        onClose={clearFlash}
      />
    </div>
  );
}

function CommonFormLayerInner({
  open,
  onClose,
  title,
  entityCode,
  viewCode,
  formData,
  formErrors,
  submitting,
  onChange,
  onSubmit,
  tabProps = {},
  modifyTabs,
  isEdit = false,
  onDelete
}) {
  const { showFlash: localShowFlash } = useFlash();

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(e, localShowFlash);
  };

  const handleDeleteClick = (e) => {
    e.preventDefault();
    if (onDelete) {
      onDelete(localShowFlash);
    }
  };

  return (
    <form onSubmit={handleFormSubmit}>
      <Layer
        open={open}
        onClose={onClose}
        title={title}
        widthClass="max-w-lg"
        loading={submitting}
        overlay={
          <div className="flex justify-between items-center pt-4 border-t border-gray-150 bg-white mt-auto w-full">
            <div className="flex gap-3">
              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="gap-1.5"
              >
                <Icon icon={Save} size={16} />
                {submitting ? "Saving..." : "Save"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
              >
                Cancel
              </Button>
            </div>
            {isEdit && onDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={handleDeleteClick}
                disabled={submitting}
                className="gap-1.5"
              >
                <Icon icon={Trash2} size={16} />
                Delete
              </Button>
            )}
          </div>
        }
      >
        <div className="py-2">
          <LayerFlashAlert />
          <EntityFormTabs
            entityCode={entityCode}
            viewCode={viewCode}
            formData={formData}
            formErrors={formErrors}
            isCreate={true}
            onChange={onChange}
            tabProps={tabProps}
            modifyTabs={modifyTabs}
            isLayer={true}
          />
        </div>
      </Layer>
    </form>
  );
}

export default function CommonFormLayer(props) {
  if (!props.open) return null;
  return (
    <FlashProvider>
      <CommonFormLayerInner {...props} />
    </FlashProvider>
  );
}
