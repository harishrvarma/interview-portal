import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-violation-rules";
const LIST_URL = "/assessment-violation-rules/list";

export function useAssessmentViolationRule({ defaultSortBy = 'violation_rule_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_violation_rule_form",
    routeName: "assessment_violation_rule",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [assessmentOptions, setAssessmentOptions] = useState([]);
  const [violationTypeOptions, setViolationTypeOptions] = useState([]);

  const fetchAssessmentOptions = useCallback(async () => {
    try {
      const res = await callApi('/assessments/list', { method: "POST", body: {} });
      const opts = (res.data?.grid_rows || []).map(a => ({
        value: String(a.assessment_id),
        label: a.title || a.assessment_code
      }));
      setAssessmentOptions([{ value: "", label: "Global / All Assessments" }, ...opts]);
      return opts;
    } catch (err) {
      showFlash("error", err.message);
      return [];
    }
  }, [showFlash]);

  const fetchViolationTypeOptions = useCallback(async () => {
    try {
      const res = await callApi('/assessment-violation-types/list', { method: "POST", body: { is_active: [1] } });
      const opts = (res.data?.grid_rows || []).map(vt => ({
        value: String(vt.violation_type_id),
        label: vt.violation_name || vt.violation_code
      }));
      setViolationTypeOptions(opts);
      return opts;
    } catch (err) {
      showFlash("error", err.message);
      return [];
    }
  }, [showFlash]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    await Promise.all([fetchAssessmentOptions(), fetchViolationTypeOptions()]);
    core.setFormData({
      assessment_id: "", 
      violation_type_id: "", 
      warning_threshold: "", 
      lock_threshold: "", 
      auto_submit_threshold: "", 
    });
  }, [core, fetchAssessmentOptions, fetchViolationTypeOptions]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      await Promise.all([fetchAssessmentOptions(), fetchViolationTypeOptions()]);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        assessment_id: record.assessment_id != null ? String(record.assessment_id) : "",
        violation_type_id: record.violation_type_id != null ? String(record.violation_type_id) : "",
        warning_threshold: record.warning_threshold != null ? String(record.warning_threshold) : "",
        lock_threshold: record.lock_threshold != null ? String(record.lock_threshold) : "",
        auto_submit_threshold: record.auto_submit_threshold != null ? String(record.auto_submit_threshold) : "",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash, fetchAssessmentOptions, fetchViolationTypeOptions]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.violation_type_id || !String(formData.violation_type_id).trim()) {
      errs.violation_type_id = "Violation Type is required.";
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
        assessment_id: formData.assessment_id ? parseInt(formData.assessment_id, 10) : null,
        violation_type_id: formData.violation_type_id ? parseInt(formData.violation_type_id, 10) : undefined,
        warning_threshold: formData.warning_threshold ? parseInt(formData.warning_threshold, 10) : null,
        lock_threshold: formData.lock_threshold ? parseInt(formData.lock_threshold, 10) : null,
        auto_submit_threshold: formData.auto_submit_threshold ? parseInt(formData.auto_submit_threshold, 10) : null,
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
        assessment_id: formData.assessment_id ? parseInt(formData.assessment_id, 10) : null,
        violation_type_id: formData.violation_type_id ? parseInt(formData.violation_type_id, 10) : undefined,
        warning_threshold: formData.warning_threshold ? parseInt(formData.warning_threshold, 10) : null,
        lock_threshold: formData.lock_threshold ? parseInt(formData.lock_threshold, 10) : null,
        auto_submit_threshold: formData.auto_submit_threshold ? parseInt(formData.auto_submit_threshold, 10) : null,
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
    assessmentOptions,
    violationTypeOptions,
    createRecord,
    updateRecord,
  };
}
