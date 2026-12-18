import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/categories";
const LIST_URL = "/categories/list";

export function useCategory({ defaultSortBy = 'path_ids', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "category_form",
    routeName: "category",
    defaultSortBy,
    defaultSortDir
  });

  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [parentCategories, setParentCategories] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(null);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async (defParentId = null) => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.parentCategories) setParentCategories(res.data.parentCategories);
      setCurrentCategory(null);

      core.setFormData({
        category_name: "",
        parent_category_id: defParentId ? String(defParentId) : "",
        description: "",
        position: "0.00",
        is_active: "1"
      });
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [core, showFlash]);

  const fetchCategory = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const category = res.data;
      setCurrentCategory(category);

      // Fetch fresh options list
      const optRes = await callApi(`${BASE_URL}/options`);
      if (optRes.data?.parentCategories) setParentCategories(optRes.data.parentCategories);

      core.setFormData({
        category_name: category.category_name || "",
        parent_category_id: category.parent_category_id != null ? String(category.parent_category_id) : "",
        description: category.description || "",
        position: category.position != null ? String(category.position) : "0.00",
        is_active: category.is_active != null ? String(category.is_active) : "1"
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.category_name?.trim()) {
      errs.category_name = "Category name is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createCategory = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        category_name: formData.category_name.trim(),
        parent_category_id: formData.parent_category_id ? parseInt(formData.parent_category_id) : null,
        description: formData.description ? formData.description.trim() : null,
        position: formData.position ? parseFloat(formData.position) : 0,
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Category created successfully.");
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

  const updateCategory = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        category_name: formData.category_name.trim(),
        parent_category_id: formData.parent_category_id ? parseInt(formData.parent_category_id) : null,
        description: formData.description ? formData.description.trim() : null,
        position: formData.position ? parseFloat(formData.position) : 0,
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Category updated successfully.");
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
    fetchCategory,
    submitting,
    parentCategories,
    currentCategory,
    createCategory,
    updateCategory
  };
}
