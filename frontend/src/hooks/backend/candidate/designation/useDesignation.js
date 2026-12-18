import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/candidate/designations";
const LIST_URL = "/candidate/designations/list";

export function useDesignation({ defaultSortBy = 'designation_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "designation_form",
    routeName: "designation",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [technicalOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      name: "",
      is_technical: "1",
    });
  }, [core]);

  const fetchDesignation = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const designation = res.data;

      core.setFormData({
        name:         designation.name || "",
        is_technical: designation.is_technical != null ? String(designation.is_technical) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.name?.trim()) {
      errs.name = "Designation name is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createDesignation = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        is_technical: parseInt(formData.is_technical)
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Designation created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors.");
      } else {
        showFlash("error", err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash, core]);

  const updateDesignation = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        is_technical: parseInt(formData.is_technical)
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Designation updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors.");
      } else {
        showFlash("error", err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    fetchFormOptions,
    fetchDesignation,
    submitting,
    technicalOptions,
    createDesignation,
    updateDesignation,
  };
}
