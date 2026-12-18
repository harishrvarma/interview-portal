import { Link } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";

/**
 * RowActions
 *
 * Props:
 *   editTo     – route string for the edit link (optional)
 *   onDelete   – function called when delete icon is clicked (optional)
 *   showEdit   – show edit icon, default true
 *   showDelete – show delete icon, default true
 *   children   – any additional action icons/buttons
 */
export default function RowActions({
  editTo,
  onEdit,
  onDelete,
  showEdit = true,
  showDelete = true,
  isEditDisabled = false,
  isDeleteDisabled = false,
  deleteDisabledTooltip = "Cannot delete",
  variant = "boxed",
  children
}) {
  const isBoxed = variant !== "unboxed" && variant !== "legacy" && variant !== "text-only";

  const editClass = isBoxed
    ? "p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
    : "text-orange-500 hover:text-orange-700 transition-colors";

  const editDisabledClass = isBoxed
    ? "p-1 rounded border border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed flex items-center justify-center"
    : "text-gray-300 cursor-not-allowed";

  const deleteClass = isBoxed
    ? "p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
    : "text-red-400 hover:text-red-650 transition-colors";

  const deleteDisabledClass = isBoxed
    ? "p-1 rounded border border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed flex items-center justify-center"
    : "text-gray-300 cursor-not-allowed";

  const iconSize = isBoxed ? 14 : 16;

  return (
    <div className={`flex items-center justify-center ${isBoxed ? "gap-1" : "gap-3"}`}>
      {showEdit && (editTo || onEdit) && (
        <Tooltip label={isEditDisabled ? "Cannot edit in this status" : "Edit"}>
          {isEditDisabled ? (
            <button
              className={editDisabledClass}
              type="button"
              disabled
            >
              <Icon icon={Pencil} size={iconSize} />
            </button>
          ) : onEdit ? (
            <button
              onClick={onEdit}
              className={editClass}
              type="button"
            >
              <Icon icon={Pencil} size={iconSize} />
            </button>
          ) : (
            <Link
              to={editTo}
              className={editClass}
            >
              <Icon icon={Pencil} size={iconSize} />
            </Link>
          )}
        </Tooltip>
      )}
      {showDelete && onDelete && (
        <Tooltip label={isDeleteDisabled ? deleteDisabledTooltip : "Delete"}>
          {isDeleteDisabled ? (
            <button
              className={deleteDisabledClass}
              type="button"
              disabled
            >
              <Icon icon={Trash2} size={iconSize} />
            </button>
          ) : (
            <button
              onClick={onDelete}
              className={deleteClass}
              type="button"
            >
              <Icon icon={Trash2} size={iconSize} />
            </button>
          )}
        </Tooltip>
      )}
      {children}
    </div>
  );
}
