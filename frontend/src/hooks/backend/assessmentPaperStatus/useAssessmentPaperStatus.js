import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-paper-statuses";
const LIST_URL = "/assessment-paper-statuses/list";

export function useAssessmentPaperStatus({ defaultSortBy = 'status_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_paper_status_form",
    routeName: "assessment_paper_status",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      status_code: "", 
      display_label: "", 
      description: "", 
      allow_candidate_entry: "1", 
    });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        status_code: record.status_code != null ? String(record.status_code) : "",
        display_label: record.display_label != null ? String(record.display_label) : "",
        description: record.description != null ? String(record.description) : "",
        allow_candidate_entry: record.allow_candidate_entry != null ? String(record.allow_candidate_entry) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.status_code?.trim?.()) {
      errs.status_code = "Status Code is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        status_code: formData.status_code?.trim?.() ?? formData.status_code,
        display_label: formData.display_label?.trim?.() ?? formData.display_label,
        description: formData.description?.trim?.() ?? formData.description,
        allow_candidate_entry: formData.allow_candidate_entry !== undefined ? parseInt(formData.allow_candidate_entry) : undefined,
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  const updateRecord = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        status_code: formData.status_code?.trim?.() ?? formData.status_code,
        display_label: formData.display_label?.trim?.() ?? formData.display_label,
        description: formData.description?.trim?.() ?? formData.description,
        allow_candidate_entry: formData.allow_candidate_entry !== undefined ? parseInt(formData.allow_candidate_entry) : undefined,
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    fetchFormOptions,
    fetchRecord,
    submitting,
    statusOptions,
    createRecord,
    updateRecord,
  };
}
