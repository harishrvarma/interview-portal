import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-violation-types";
const LIST_URL = "/assessment-violation-types/list";

export function useAssessmentViolationType({ defaultSortBy = 'violation_type_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_violation_type_form",
    routeName: "assessment_violation_type",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ]);

  const [serviceOptions, setServiceOptions] = useState([]);

  const fetchServiceOptions = useCallback(async () => {
    try {
      const res = await callApi('/assessment-services/list', { method: "POST", body: { is_active: [1] } });
      const opts = (res.data?.grid_rows || []).map(s => ({
        value: String(s.service_id),
        label: s.service_name || s.service_code
      }));
      setServiceOptions(opts);
      return opts;
    } catch (err) {
      showFlash("error", err.message);
      return [];
    }
  }, [showFlash]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    await fetchServiceOptions();
    core.setFormData({
      violation_code: "", 
      violation_name: "", 
      description: "", 
      is_active: "1", 
      service_ids: []
    });
  }, [core, fetchServiceOptions]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      await fetchServiceOptions();
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        violation_code: record.violation_code != null ? String(record.violation_code) : "",
        violation_name: record.violation_name != null ? String(record.violation_name) : "",
        description: record.description != null ? String(record.description) : "",
        is_active: record.is_active != null ? String(record.is_active) : "1",
        service_ids: record.service_ids || []
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash, fetchServiceOptions]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.violation_code?.trim?.()) {
      errs.violation_code = "Violation Code is required.";
    }
    if (!formData.violation_name?.trim?.()) {
      errs.violation_name = "Violation Name is required.";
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
        violation_code: formData.violation_code?.trim?.() ?? formData.violation_code,
        violation_name: formData.violation_name?.trim?.() ?? formData.violation_name,
        description: formData.description?.trim?.() ?? formData.description,
        is_active: formData.is_active !== undefined ? parseInt(formData.is_active) : undefined,
        service_ids: formData.service_ids ? formData.service_ids.map(id => parseInt(id, 10)) : []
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
        violation_code: formData.violation_code?.trim?.() ?? formData.violation_code,
        violation_name: formData.violation_name?.trim?.() ?? formData.violation_name,
        description: formData.description?.trim?.() ?? formData.description,
        is_active: formData.is_active !== undefined ? parseInt(formData.is_active) : undefined,
        service_ids: formData.service_ids ? formData.service_ids.map(id => parseInt(id, 10)) : []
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
    serviceOptions,
    createRecord,
    updateRecord,
  };
}
