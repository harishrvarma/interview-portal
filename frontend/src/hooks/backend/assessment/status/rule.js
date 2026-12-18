import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-status-rules";
const LIST_URL = "/assessment-status-rules/list";

export function useAssessmentStatusRule({ defaultSortBy = 'status_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_status_rule_form",
    routeName: "assessment_status_rule",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [driveStatusOptions, setDriveStatusOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchOptions = useCallback(async () => {
    try {
      const res = await callApi(`/assessment-statuses/options`);
      setDriveStatusOptions(res.data || []);
      return res.data || [];
    } catch (err) {
      showFlash("error", err.message);
      return [];
    }
  }, [showFlash]);

  const fetchFormOptions = useCallback(async () => {
    await fetchOptions();
    core.setFormData({
      assessment_status_id: "",
      assessment_timeframe: "",
      paper_timeframe: "",
      configured_type: "Proper",
      display_label: "",
      description: "",
      bgcolor: "#6b7280",
    });
  }, [core, fetchOptions]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      await fetchOptions();
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;
      core.setFormData({
        assessment_status_id: record.assessment_status_id != null ? String(record.assessment_status_id) : "",
        assessment_timeframe: record.assessment_timeframe || "",
        paper_timeframe: record.paper_timeframe || "",
        configured_type: record.configured_type || "Proper",
        display_label: record.display_label || "",
        description: record.description || "",
        bgcolor: record.bgcolor || "#6b7280",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash, fetchOptions]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.configured_type) {
      errs.configured_type = "Configured Type is required.";
    }
    if (!formData.display_label?.trim?.()) {
      errs.display_label = "Current Stage label is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const buildBody = (formData) => ({
    assessment_status_id: formData.assessment_status_id ? parseInt(formData.assessment_status_id, 10) : null,
    assessment_timeframe: formData.assessment_timeframe || null,
    paper_timeframe: formData.paper_timeframe || null,
    configured_type: formData.configured_type || "Proper",
    display_label: formData.display_label?.trim?.() || null,
    description: formData.description?.trim?.() || null,
    bgcolor: formData.bgcolor || null,
  });

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: "POST", body: buildBody(formData) });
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
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body: buildBody(formData) });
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
    driveStatusOptions,
    validateForm,
    createRecord,
    updateRecord,
  };
}
