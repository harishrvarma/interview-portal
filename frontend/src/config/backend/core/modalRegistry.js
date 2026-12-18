/**
 * modalRegistry
 *
 * Maps modal_type (stored in entity_massactions.on_success_config.modal_type)
 * to the actual React component to render.
 *
 * Every registered component receives this standard interface:
 *   show         {boolean}   — controls visibility
 *   selectedIds  {number[]}  — ids selected in the grid
 *   onClose      {function}  — close the modal
 *   onSuccess    {function}  — call this when the modal action completes
 *   ...props                 — anything from on_success_config.props spread in
 *
 * To add a new modal:
 *   1. Create the component
 *   2. Import it here
 *   3. Add a key → component entry below
 */

import DependencyModal from "@/components/backend/entity/column/DependencyModal";

const modalRegistry = {
  dependency_modal: DependencyModal,
};

export default modalRegistry;
