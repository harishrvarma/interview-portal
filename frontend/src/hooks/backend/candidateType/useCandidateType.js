import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/candidate-types";
const LIST_URL = "/candidate-types/list";

export function useCandidateType({ defaultSortBy = 'candidate_type_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "candidate_type_form",
    routeName: "candidate_type",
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
      candidate_type_code: "", 
      candidate_type_name: "", 
      description: "", 
      is_active: "1", 
    });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        candidate_type_code: record.candidate_type_code != null ? String(record.candidate_type_code) : "",
        candidate_type_name: record.candidate_type_name != null ? String(record.candidate_type_name) : "",
        description: record.description != null ? String(record.description) : "",
        is_active: record.is_active != null ? String(record.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.candidate_type_code?.trim?.()) {
      errs.candidate_type_code = "Type Code is required.";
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
        candidate_type_code: formData.candidate_type_code?.trim?.() ?? formData.candidate_type_code,
        candidate_type_name: formData.candidate_type_name?.trim?.() ?? formData.candidate_type_name,
        description: formData.description?.trim?.() ?? formData.description,
        is_active: formData.is_active !== undefined ? parseInt(formData.is_active) : undefined,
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
        candidate_type_code: formData.candidate_type_code?.trim?.() ?? formData.candidate_type_code,
        candidate_type_name: formData.candidate_type_name?.trim?.() ?? formData.candidate_type_name,
        description: formData.description?.trim?.() ?? formData.description,
        is_active: formData.is_active !== undefined ? parseInt(formData.is_active) : undefined,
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
