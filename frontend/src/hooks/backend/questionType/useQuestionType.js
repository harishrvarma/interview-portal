import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/question-types";
const LIST_URL = "/question-types/list";

export function useQuestionType({ defaultSortBy = 'question_type_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "question_type_form",
    routeName: "question_type",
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
      type_code: "", 
      type_name: "", 
      input_component: "", 
      evaluator_engine: "", 
      max_options_allowed: "", 
      position: "", 
      status: "1", 
    });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        type_code: record.type_code != null ? String(record.type_code) : "",
        type_name: record.type_name != null ? String(record.type_name) : "",
        input_component: record.input_component != null ? String(record.input_component) : "",
        evaluator_engine: record.evaluator_engine != null ? String(record.evaluator_engine) : "",
        max_options_allowed: record.max_options_allowed != null ? String(record.max_options_allowed) : "",
        position: record.position != null ? String(record.position) : "",
        status: record.status != null ? String(record.status) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.type_code?.trim?.()) {
      errs.type_code = "Type Code is required.";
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
        type_code: formData.type_code?.trim?.() ?? formData.type_code,
        type_name: formData.type_name?.trim?.() ?? formData.type_name,
        input_component: formData.input_component?.trim?.() ?? formData.input_component,
        evaluator_engine: formData.evaluator_engine?.trim?.() ?? formData.evaluator_engine,
        max_options_allowed: formData.max_options_allowed?.trim?.() ?? formData.max_options_allowed,
        position: formData.position?.trim?.() ?? formData.position,
        status: formData.status !== undefined ? parseInt(formData.status) : undefined,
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
        type_code: formData.type_code?.trim?.() ?? formData.type_code,
        type_name: formData.type_name?.trim?.() ?? formData.type_name,
        input_component: formData.input_component?.trim?.() ?? formData.input_component,
        evaluator_engine: formData.evaluator_engine?.trim?.() ?? formData.evaluator_engine,
        max_options_allowed: formData.max_options_allowed?.trim?.() ?? formData.max_options_allowed,
        position: formData.position?.trim?.() ?? formData.position,
        status: formData.status !== undefined ? parseInt(formData.status) : undefined,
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
