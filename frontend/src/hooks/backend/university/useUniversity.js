import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/universities";
const LIST_URL = "/universities/list";

export function useUniversity({ defaultSortBy = 'university_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "university_form",
    routeName: "university",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({ university_name: "" });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({ university_name: record.university_name || "" });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.university_name?.trim()) errs.university_name = "University name is required.";
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: "POST", body: { university_name: formData.university_name.trim() } });
      showFlash("success", res.message || "University created successfully.");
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
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body: { university_name: formData.university_name.trim() } });
      showFlash("success", res.message || "University updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  return { ...core, fetchFormOptions, fetchRecord, submitting, createRecord, updateRecord };
}
