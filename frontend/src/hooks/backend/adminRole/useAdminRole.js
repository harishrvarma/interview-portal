import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/admin-roles";
const LIST_URL = "/admin-roles/list";

export function useAdminRole({ defaultSortBy = 'role_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "admin_role_form",
    routeName: "admin_role",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      name: "",
      description: "",
    });
  }, [core]);

  const fetchAdminRole = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const role = res.data;

      core.setFormData({
        name:        role.name || "",
        description: role.description || "",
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
      errs.name = "Role name is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createAdminRole = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        description: (formData.description || "").trim()
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Role created successfully.");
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

  const updateAdminRole = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        name: formData.name.trim(),
        description: (formData.description || "").trim()
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Role updated successfully.");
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
    fetchAdminRole,
    submitting,
    createAdminRole,
    updateAdminRole,
  };
}
