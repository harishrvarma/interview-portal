import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/college-course-branches";
const LIST_URL = "/college-course-branches/list";

export function useBranch({ defaultSortBy = 'branch_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "branch_form",
    routeName: "college_course_branch",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ]);
  const [coreTechOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const sec = String(now.getSeconds()).padStart(2, '0');
    const rand = String(Math.floor(100 + Math.random() * 900));

    core.setFormData({
      branch_code: `CBC${year}${month}${day}${hour}${min}${sec}${rand}`,
      display_label: "",
      is_core_tech: "0",
      is_active: "1",
    });
  }, [core]);

  const fetchBranch = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const branch = res.data;

      core.setFormData({
        branch_code:   branch.branch_code || "",
        display_label: branch.display_label || "",
        is_core_tech:  branch.is_core_tech != null ? String(branch.is_core_tech) : "0",
        is_active:     branch.is_active != null ? String(branch.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.branch_code?.trim()) {
      errs.branch_code = "Branch code is required.";
    }
    if (!formData.display_label?.trim()) {
      errs.display_label = "Branch name is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createBranch = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        branch_code: formData.branch_code.trim(),
        display_label: formData.display_label.trim(),
        is_core_tech: parseInt(formData.is_core_tech),
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Branch created successfully.");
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

  const updateBranch = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        branch_code: formData.branch_code.trim(),
        display_label: formData.display_label.trim(),
        is_core_tech: parseInt(formData.is_core_tech),
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Branch updated successfully.");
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
    fetchBranch,
    submitting,
    statusOptions,
    coreTechOptions,
    createBranch,
    updateBranch,
  };
}
