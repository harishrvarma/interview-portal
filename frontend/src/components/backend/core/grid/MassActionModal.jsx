import modalRegistry from "@/config/backend/core/modalRegistry";

/**
 * MassActionModal
 *
 * Resolves the correct modal component from modalRegistry using
 * action.on_success_config.modal_type and renders it.
 *
 * Props:
 *  action      – the active massaction object (contains on_success_config)
 *  selectedIds – ids selected in the grid
 *  onClose     – close handler
 *  onSuccess   – called when modal action completes (triggers grid refresh if needed)
 */
export default function MassActionModal({ action, selectedIds, onClose, onSuccess }) {
  if (!action) return null;

  const config    = action.on_success_config || {};
  const modalType = config.modal_type;
  const props     = config.props || {};

  const Component = modalRegistry[modalType];

  if (!Component) {
    console.error(`[MassActionModal] No component registered for modal_type: "${modalType}"`);
    return null;
  }

  const handleSuccess = () => {
    onClose();
    if (props.refresh_on_close !== false) onSuccess?.();
  };

  return (
    <Component
      show={true}
      selectedIds={selectedIds}
      onClose={onClose}
      onSuccess={handleSuccess}
      {...props}
    />
  );
}
