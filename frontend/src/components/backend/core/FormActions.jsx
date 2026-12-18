import { useRef } from "react";
import Button from "@/components/backend/core/Button";
import Icon from "@/components/backend/core/Icon";
import { Save } from "lucide-react";

/**
 * FormActions
 *
 * Reusable Save / Save & Continue / Cancel button bar.
 *
 * ── Form-level usage (default) ───────────────────────────────────────────────
 * Place it inside a <form> element. Buttons use type="submit" so the form's
 * onSubmit fires. The parent reads `saveMode` via the ref it passes in.
 *
 *   <FormActions
 *     submitting={submitting}
 *     saveModeRef={saveModeRef}       // useRef("save") owned by parent
 *     onCancel={() => navigate("...")}
 *   />
 *
 * ── Tab-level usage ───────────────────────────────────────────────────────────
 * Place it inside a tab component. Pass direct async handlers instead of a
 * saveModeRef. Buttons become type="button" and call the handlers directly,
 * so only that tab's logic (validation + API) runs.
 *
 *   <FormActions
 *     submitting={submitting}
 *     onSave={async () => { await saveTabData(); navigate("..."); }}
 *     onSaveAndContinue={async () => { await saveTabData(); }}
 *     onCancel={() => navigate("...")}
 *   />
 *
 * Props:
 *  submitting          {boolean}          – disables buttons while saving
 *  saveModeRef         {React.MutableRef}  – ref("save"|"saveAndContinue"), form-level only
 *  onSave              {function}          – tab-level save handler
 *  onSaveAndContinue   {function}          – tab-level save & continue handler
 *  onCancel            {function}          – cancel / back navigation
 *  saveLabel            {string}            – override "Save" label
 *  saveAndContinueLabel{string}            – override "Save & Continue" label
 *  cancelLabel          {string}            – override "Cancel" label
 *  className           {string}            – extra wrapper classes
 */
export default function FormActions({
  submitting = false,
  saveModeRef,
  onSave,
  onSaveAndContinue,
  onCancel,
  saveLabel = "Save",
  saveAndContinueLabel = "Save & Continue",
  cancelLabel = "Cancel",
  className = "",
  showSaveAndContinue = true,
  saveDisabled = false,
}) {
  // Internal ref used when caller doesn't provide one (form-level fallback)
  const internalRef = useRef("save");
  const modeRef = saveModeRef ?? internalRef;

  // Tab-level mode: direct handlers provided, no form submit
  const isTabLevel = typeof onSave === "function" || typeof onSaveAndContinue === "function";

  const handleSave = isTabLevel
    ? () => onSave?.()
    : () => { modeRef.current = "save"; };

  const handleSaveAndContinue = isTabLevel
    ? () => onSaveAndContinue?.()
    : () => { modeRef.current = "saveAndContinue"; };

  const saveType = isTabLevel ? "button" : "submit";
  const saveAndContinueType = isTabLevel ? "button" : "submit";

  const isSaving = submitting && (!isTabLevel ? modeRef.current === "save" : false);
  const isSavingAndContinue = submitting && (!isTabLevel ? modeRef.current === "saveAndContinue" : false);

  const defaultClasses = className ? "" : "border-t border-gray-200 px-6 pb-6 pt-4";

  return (
    <div className={`flex items-center gap-3 ${defaultClasses} ${className}`}>
      <Button
        type={saveType}
        variant="primary"
        disabled={submitting || saveDisabled}
        onClick={handleSave}
        className="gap-1.5"
      >
        <Icon icon={Save} size={16} />
        {isSaving ? "Saving..." : saveLabel}
      </Button>

      {showSaveAndContinue && (
        <Button
          type={saveAndContinueType}
          variant="primary"
          disabled={submitting || saveDisabled}
          onClick={handleSaveAndContinue}
          className="gap-1.5"
        >
          <Icon icon={Save} size={16} />
          {isSavingAndContinue ? "Saving..." : saveAndContinueLabel}
        </Button>
      )}

      {onCancel && (
        <Button
          variant="secondary"
          type="button"
          onClick={onCancel}
          className="gap-1.5"
        >
          {cancelLabel}
        </Button>
      )}
    </div>
  );
}
