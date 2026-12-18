import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/difficulty-statuses";
const LIST_URL = "/difficulty-statuses/list";

export function useStatus({ defaultSortBy = 'difficulty_status_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "difficulty_status_form",
    routeName: "difficulty_status",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      code: "",
      display_label: "",
      bgcolor: "",
      position: "",
      default_marks: "1",
      default_time: "1.00",
    });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        code: record.code != null ? String(record.code) : "",
        display_label: record.display_label != null ? String(record.display_label) : "",
        bgcolor: record.bgcolor != null ? String(record.bgcolor) : "",
        position: record.position != null ? String(record.position) : "",
        default_marks: record.default_marks != null ? String(record.default_marks) : "1",
        default_time: record.default_time != null ? String(record.default_time) : "60",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.code?.trim?.()) {
      errs.code = "Code is required.";
    }
    if (!formData.display_label?.trim?.()) {
      errs.display_label = "Display Label is required.";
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
        code: formData.code?.trim?.() ?? formData.code,
        display_label: formData.display_label?.trim?.() ?? formData.display_label,
        bgcolor: formData.bgcolor?.trim?.() ?? formData.bgcolor,
        position: formData.position ? parseInt(formData.position) : undefined,
        default_marks: formData.default_marks ? parseInt(formData.default_marks) : undefined,
        default_time: formData.default_time ? parseFloat(formData.default_time) : undefined,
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
        code: formData.code?.trim?.() ?? formData.code,
        display_label: formData.display_label?.trim?.() ?? formData.display_label,
        bgcolor: formData.bgcolor?.trim?.() ?? formData.bgcolor,
        position: formData.position ? parseInt(formData.position) : undefined,
        default_marks: formData.default_marks ? parseInt(formData.default_marks) : undefined,
        default_time: formData.default_time ? parseFloat(formData.default_time) : undefined,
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
    createRecord,
    updateRecord,
  };
}
