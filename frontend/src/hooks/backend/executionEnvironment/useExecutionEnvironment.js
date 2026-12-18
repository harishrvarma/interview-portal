import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/execution-environments";
const LIST_URL = "/execution-environments/list";

export function useExecutionEnvironment({ defaultSortBy = 'id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "execution_environment_form",
    routeName: "execution_environment",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ]);
  const [runtimeTypeOptions] = useState([
    { value: "programming_language", label: "Programming Language" },
    { value: "database", label: "Database" },
    { value: "scripting", label: "Scripting" },
    { value: "shell", label: "Shell" },
    { value: "other", label: "Other" },
  ]);
  const [booleanOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      runtime_name: "",
      runtime_code: "",
      runtime_type: "programming_language",
      judge0_language_id: "",
      judge0_language_name: "",
      monaco_language_id: "",
      file_extension: "",
      version: "",
      supports_stdin: "1",
      supports_function_mode: "0",
      is_supported_in_judge0: "1",
      is_supported_in_monaco: "1",
      is_working: "0",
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
        runtime_name: record.runtime_name != null ? String(record.runtime_name) : "",
        runtime_code: record.runtime_code != null ? String(record.runtime_code) : "",
        runtime_type: record.runtime_type != null ? String(record.runtime_type) : "programming_language",
        judge0_language_id: record.judge0_language_id != null ? String(record.judge0_language_id) : "",
        judge0_language_name: record.judge0_language_name != null ? String(record.judge0_language_name) : "",
        monaco_language_id: record.monaco_language_id != null ? String(record.monaco_language_id) : "",
        file_extension: record.file_extension != null ? String(record.file_extension) : "",
        version: record.version != null ? String(record.version) : "",
        supports_stdin: record.supports_stdin != null ? String(record.supports_stdin) : "1",
        supports_function_mode: record.supports_function_mode != null ? String(record.supports_function_mode) : "0",
        is_supported_in_judge0: record.is_supported_in_judge0 != null ? String(record.is_supported_in_judge0) : "1",
        is_supported_in_monaco: record.is_supported_in_monaco != null ? String(record.is_supported_in_monaco) : "1",
        is_working: record.is_working != null ? String(record.is_working) : "0",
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
    if (!formData.runtime_name?.trim?.()) {
      errs.runtime_name = "Runtime Name is required.";
    }
    if (!formData.runtime_code?.trim?.()) {
      errs.runtime_code = "Runtime Code is required.";
    }
    if (!formData.runtime_type?.trim?.()) {
      errs.runtime_type = "Runtime Type is required.";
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
        runtime_name: formData.runtime_name?.trim?.() ?? formData.runtime_name,
        runtime_code: formData.runtime_code?.trim?.() ?? formData.runtime_code,
        runtime_type: formData.runtime_type?.trim?.() ?? formData.runtime_type,
        judge0_language_id: formData.judge0_language_id !== "" && formData.judge0_language_id != null ? parseInt(formData.judge0_language_id) : null,
        judge0_language_name: formData.judge0_language_name?.trim?.() || null,
        monaco_language_id: formData.monaco_language_id?.trim?.() || null,
        file_extension: formData.file_extension?.trim?.() || null,
        version: formData.version?.trim?.() || null,
        supports_stdin: formData.supports_stdin !== undefined ? parseInt(formData.supports_stdin) : undefined,
        supports_function_mode: formData.supports_function_mode !== undefined ? parseInt(formData.supports_function_mode) : undefined,
        is_supported_in_judge0: formData.is_supported_in_judge0 !== undefined ? parseInt(formData.is_supported_in_judge0) : undefined,
        is_supported_in_monaco: formData.is_supported_in_monaco !== undefined ? parseInt(formData.is_supported_in_monaco) : undefined,
        is_working: formData.is_working !== undefined ? parseInt(formData.is_working) : undefined,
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
        runtime_name: formData.runtime_name?.trim?.() ?? formData.runtime_name,
        runtime_code: formData.runtime_code?.trim?.() ?? formData.runtime_code,
        runtime_type: formData.runtime_type?.trim?.() ?? formData.runtime_type,
        judge0_language_id: formData.judge0_language_id !== "" && formData.judge0_language_id != null ? parseInt(formData.judge0_language_id) : null,
        judge0_language_name: formData.judge0_language_name?.trim?.() || null,
        monaco_language_id: formData.monaco_language_id?.trim?.() || null,
        file_extension: formData.file_extension?.trim?.() || null,
        version: formData.version?.trim?.() || null,
        supports_stdin: formData.supports_stdin !== undefined ? parseInt(formData.supports_stdin) : undefined,
        supports_function_mode: formData.supports_function_mode !== undefined ? parseInt(formData.supports_function_mode) : undefined,
        is_supported_in_judge0: formData.is_supported_in_judge0 !== undefined ? parseInt(formData.is_supported_in_judge0) : undefined,
        is_supported_in_monaco: formData.is_supported_in_monaco !== undefined ? parseInt(formData.is_supported_in_monaco) : undefined,
        is_working: formData.is_working !== undefined ? parseInt(formData.is_working) : undefined,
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
    runtimeTypeOptions,
    booleanOptions,
    createRecord,
    updateRecord,
  };
}
