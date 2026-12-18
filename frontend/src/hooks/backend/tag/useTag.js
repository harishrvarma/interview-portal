import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/tags";
const LIST_URL = "/tags/list";

export function useTag({ defaultSortBy = 'position', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "tag_form",
    routeName: "tag",
    defaultSortBy,
    defaultSortDir
  });

  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [currentTag, setCurrentTag] = useState(null);
  const [statusOptions, setStatusOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.statusOptions) {
        setStatusOptions(res.data.statusOptions);
      }
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  const resetForm = useCallback(() => {
    setCurrentTag(null);
    core.setFormErrors({});
    core.setFormData({
      name: "",
      position: "0.00",
      is_active: "1"
    });
  }, [core]);

  const fetchTag = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const tag = res.data;
      setCurrentTag(tag);

      core.setFormData({
        name: tag.name || "",
        position: tag.position != null ? String(tag.position) : "0.00",
        is_active: tag.is_active != null ? String(tag.is_active) : "1"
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
      errs.name = "Tag name is required.";
    } else if (formData.name.trim().length > 100) {
      errs.name = "Tag name cannot exceed 100 characters.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createTag = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        position: formData.position ? parseFloat(formData.position) : 0,
        is_active: parseInt(formData.is_active)
      };
      await callApi(`${BASE_URL}/create`, { method: "POST", body });
      showFlash("success", "Tag created successfully.");
      if (onSuccess) onSuccess();
      resetForm();
    } catch (err) {
      if (err.errors) core.setFormErrors(err.errors);
      else showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, resetForm, showFlash, core]);

  const updateTag = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        position: formData.position ? parseFloat(formData.position) : 0,
        is_active: parseInt(formData.is_active)
      };
      await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", "Tag updated successfully.");
      if (onSuccess) onSuccess();
    } catch (err) {
      if (err.errors) core.setFormErrors(err.errors);
      else showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    submitting,
    currentTag,
    statusOptions,
    fetchFormOptions,
    resetForm,
    fetchTag,
    validateForm,
    createTag,
    updateTag
  };
}
