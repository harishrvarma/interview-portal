import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-candidate-paper-statuses";
const LIST_URL = "/assessment-candidate-paper-statuses/list";

export function useAssessmentCandidatePaperStatus({ defaultSortBy = 'status_id', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_candidate_paper_status_form",
    routeName: "assessment_candidate_paper_status",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [yesNoOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const [nextStatusOptions, setNextStatusOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      setNextStatusOptions(res.data || []);
      return res.data || [];
    } catch (err) {
      showFlash("error", err.message);
      return [];
    }
  }, [showFlash]);

  const fetchFormOptions = useCallback(async () => {
    const opts = await fetchOptions();
    core.setFormData({
      status_code: "",
      display_label: "",
      is_editable: "1",
      is_selectable: "0",
      is_deletable: "1",
      next_status_ids: opts.map(o => parseInt(o.value, 10)),
      bgcolor: "#ffffff",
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
        status_code:           record.status_code           != null ? String(record.status_code)           : "",
        display_label:         record.display_label         != null ? String(record.display_label)         : "",
        is_editable:           record.is_editable           != null ? String(record.is_editable           ? 1 : 0) : "1",
        is_selectable:         record.is_selectable         != null ? String(record.is_selectable         ? 1 : 0) : "0",
        is_deletable:          record.is_deletable          != null ? String(record.is_deletable          ? 1 : 0) : "1",
        next_status_ids:       Array.isArray(record.next_status_ids) ? record.next_status_ids.map(Number) : [],
        bgcolor:               record.bgcolor || "#ffffff",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash, fetchOptions]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.status_code?.trim?.()) {
      errs.status_code = "Status Code is required.";
    }
    if (!formData.display_label?.trim?.()) {
      errs.display_label = "Display Label is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const buildBody = (formData) => ({
    status_code:           formData.status_code?.trim?.()   ?? formData.status_code,
    display_label:         formData.display_label?.trim?.() ?? formData.display_label,
    is_editable:           formData.is_editable           !== undefined ? parseInt(formData.is_editable)           : undefined,
    is_selectable:         formData.is_selectable         !== undefined ? parseInt(formData.is_selectable)         : undefined,
    is_deletable:          formData.is_deletable          !== undefined ? parseInt(formData.is_deletable)          : undefined,
    next_status_ids:       Array.isArray(formData.next_status_ids) ? formData.next_status_ids.map(Number) : [],
    bgcolor:               formData.bgcolor || null,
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
    yesNoOptions,
    nextStatusOptions,
    createRecord,
    updateRecord,
  };
}
