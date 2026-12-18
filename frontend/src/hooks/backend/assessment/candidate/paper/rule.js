import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-candidate-paper-rules";
const LIST_URL = "/assessment-candidate-paper-rules/list";

export function useAssessmentCandidatePaperRule({ defaultSortBy = 'rule_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_candidate_paper_rule_form",
    routeName: "assessment_candidate_paper_rule",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [apiLoading, setApiLoading] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const timeframeOptions = [
    { value: "FUTURE", label: "FUTURE" },
    { value: "CURRENT", label: "CURRENT" },
    { value: "PAST", label: "PAST" }
  ];

  const uiSeverityOptions = [
    { value: "info", label: "Info" },
    { value: "success", label: "Success" },
    { value: "warning", label: "Warning" },
    { value: "error", label: "Error" }
  ];

  const allowEntryOptions = [
    { value: "1", label: "Yes" },
    { value: "0", label: "No" }
  ];

  const isActiveOptions = [
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" }
  ];

  const fetchFormOptions = useCallback(async () => {
    try {
      setApiLoading(true);
      const res = await callApi("/assessment-candidate-paper-statuses/list", {
        method: "POST",
        body: {}
      });
      const statuses = res.data?.grid_rows || [];
      setStatusOptions(statuses.map(s => ({ value: String(s.status_id), label: s.display_label })));

      core.setFormData({
        paper_timeframe_code: "FUTURE",
        candidate_paper_status_id: "",
        allow_entry: "0",
        can_modify_answers: "0",
        ui_severity_code: "warning",
        display_title: "",
        display_sub_message: "",
        bgcolor: "#3b82f6",
        description: "",
        is_active: "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setApiLoading(false);
    }
  }, [core, showFlash]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      setApiLoading(true);
      core.setError("");
      
      const optRes = await callApi("/assessment-candidate-paper-statuses/list", {
        method: "POST",
        body: {}
      });
      const statuses = optRes.data?.grid_rows || [];
      setStatusOptions(statuses.map(s => ({ value: String(s.status_id), label: s.display_label })));

      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const record = res.data;

      core.setFormData({
        paper_timeframe_code:      record.paper_timeframe_code || "",
        candidate_paper_status_id: record.candidate_paper_status_id || "",
        allow_entry:               record.allow_entry !== undefined ? String(record.allow_entry) : "0",
        can_modify_answers:        record.can_modify_answers !== undefined ? String(record.can_modify_answers) : "0",
        ui_severity_code:          record.ui_severity_code || "warning",
        display_title:             record.display_title || "",
        display_sub_message:       record.display_sub_message || "",
        bgcolor:                   record.bgcolor || "#3b82f6",
        description:               record.description || "",
        is_active:                 record.is_active !== undefined ? String(record.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setApiLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.paper_timeframe_code) {
      errs.paper_timeframe_code = "Timeframe is required.";
    }
    if (!formData.candidate_paper_status_id) {
      errs.candidate_paper_status_id = "Candidate paper status is required.";
    }
    if (!formData.display_title?.trim()) {
      errs.display_title = "Display title is required.";
    }
    if (!formData.display_sub_message?.trim()) {
      errs.display_sub_message = "Display sub message is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) {
      showFlash("error", "Please fix validation errors.");
      return;
    }
    try {
      setApiLoading(true);
      const body = {
        paper_timeframe_code:      formData.paper_timeframe_code,
        candidate_paper_status_id: parseInt(formData.candidate_paper_status_id),
        allow_entry:               parseInt(formData.allow_entry),
        can_modify_answers:        parseInt(formData.can_modify_answers),
        ui_severity_code:          formData.ui_severity_code,
        display_title:             formData.display_title.trim(),
        display_sub_message:       formData.display_sub_message.trim(),
        bgcolor:                   formData.bgcolor || null,
        description:               formData.description ? formData.description.trim() : null,
        is_active:                 parseInt(formData.is_active)
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Rule created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors.");
      } else {
        showFlash("error", err.message);
      }
    } finally {
      setApiLoading(false);
    }
  }, [validateForm, showFlash, core]);

  const updateRecord = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) {
      showFlash("error", "Please fix validation errors.");
      return;
    }
    try {
      setApiLoading(true);
      const body = {
        paper_timeframe_code:      formData.paper_timeframe_code,
        candidate_paper_status_id: parseInt(formData.candidate_paper_status_id),
        allow_entry:               parseInt(formData.allow_entry),
        can_modify_answers:        parseInt(formData.can_modify_answers),
        ui_severity_code:          formData.ui_severity_code,
        display_title:             formData.display_title.trim(),
        display_sub_message:       formData.display_sub_message.trim(),
        bgcolor:                   formData.bgcolor || null,
        description:               formData.description ? formData.description.trim() : null,
        is_active:                 parseInt(formData.is_active)
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Rule updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors.");
      } else {
        showFlash("error", err.message);
      }
    } finally {
      setApiLoading(false);
    }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    apiLoading,
    timeframeOptions,
    statusOptions,
    uiSeverityOptions,
    allowEntryOptions,
    isActiveOptions,
    fetchFormOptions,
    fetchRecord,
    createRecord,
    updateRecord,
    validateForm
  };
}
