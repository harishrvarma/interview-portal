import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-candidate-violation-summaries";
const LIST_URL = "/assessment-candidate-violation-summaries/list";

export function useAssessmentCandidateViolationSummary({ defaultSortBy = 'candidate_violation_summary_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_candidate_violation_summary_form",
    routeName: "assessment_candidate_violation_summary",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [candidatePaperOptions, setCandidatePaperOptions] = useState([]);
  const [violationTypeOptions, setViolationTypeOptions] = useState([]);

  const fetchCandidatePaperOptions = useCallback(async () => {
    try {
      const res = await callApi('/entity-config/options/assessment_candidate_violation_summary?column_code=candidate_paper_id', { method: "GET" });
      const opts = (res.data || []).map(cp => ({
        value: String(cp.value),
        label: cp.label
      }));
      setCandidatePaperOptions(opts);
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
        label: vt.violation_code || vt.violation_name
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
    await Promise.all([fetchCandidatePaperOptions(), fetchViolationTypeOptions()]);
    core.setFormData({
      candidate_paper_id: "", 
      violation_type_id: "", 
      total_count: "0", 
      first_violation_at: "", 
      last_violation_at: ""
    });
  }, [core, fetchCandidatePaperOptions, fetchViolationTypeOptions]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      await Promise.all([fetchCandidatePaperOptions(), fetchViolationTypeOptions()]);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        candidate_paper_id: record.candidate_paper_id != null ? String(record.candidate_paper_id) : "",
        violation_type_id: record.violation_type_id != null ? String(record.violation_type_id) : "",
        total_count: record.total_count != null ? String(record.total_count) : "0",
        first_violation_at: record.first_violation_at != null ? String(record.first_violation_at).substring(0, 16) : "",
        last_violation_at: record.last_violation_at != null ? String(record.last_violation_at).substring(0, 16) : "",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash, fetchCandidatePaperOptions, fetchViolationTypeOptions]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.candidate_paper_id || !String(formData.candidate_paper_id).trim()) {
      errs.candidate_paper_id = "Candidate Paper Attempt is required.";
    }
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
        candidate_paper_id: formData.candidate_paper_id ? parseInt(formData.candidate_paper_id, 10) : undefined,
        violation_type_id: formData.violation_type_id ? parseInt(formData.violation_type_id, 10) : undefined,
        total_count: formData.total_count ? parseInt(formData.total_count, 10) : 0,
        first_violation_at: formData.first_violation_at ? new Date(formData.first_violation_at).toISOString() : null,
        last_violation_at: formData.last_violation_at ? new Date(formData.last_violation_at).toISOString() : null,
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
        candidate_paper_id: formData.candidate_paper_id ? parseInt(formData.candidate_paper_id, 10) : undefined,
        violation_type_id: formData.violation_type_id ? parseInt(formData.violation_type_id, 10) : undefined,
        total_count: formData.total_count ? parseInt(formData.total_count, 10) : 0,
        first_violation_at: formData.first_violation_at ? new Date(formData.first_violation_at).toISOString() : null,
        last_violation_at: formData.last_violation_at ? new Date(formData.last_violation_at).toISOString() : null,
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
    candidatePaperOptions,
    violationTypeOptions,
    createRecord,
    updateRecord,
  };
}
