import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/college-courses";
const LIST_URL = "/college-courses/list";

export function useCourse({ defaultSortBy = 'course_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "course_form",
    routeName: "college_course",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ]);
  const [pgOptions] = useState([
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
      course_code: `CCC${year}${month}${day}${hour}${min}${sec}${rand}`,
      display_label: "",
      is_postgraduate: "0",
      is_active: "1",
    });
  }, [core]);

  const fetchCourse = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      const course = res.data;

      core.setFormData({
        course_code:     course.course_code || "",
        display_label:   course.display_label || "",
        is_postgraduate: course.is_postgraduate != null ? String(course.is_postgraduate) : "0",
        is_active:       course.is_active != null ? String(course.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.course_code?.trim()) {
      errs.course_code = "Course code is required.";
    }
    if (!formData.display_label?.trim()) {
      errs.display_label = "Course name (display label) is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createCourse = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        course_code: formData.course_code.trim(),
        display_label: formData.display_label.trim(),
        is_postgraduate: parseInt(formData.is_postgraduate),
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Course created successfully.");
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

  const updateCourse = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
        course_code: formData.course_code.trim(),
        display_label: formData.display_label.trim(),
        is_postgraduate: parseInt(formData.is_postgraduate),
        is_active: parseInt(formData.is_active)
      };
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
      showFlash("success", res.message || "Course updated successfully.");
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
    fetchCourse,
    submitting,
    statusOptions,
    pgOptions,
    createCourse,
    updateCourse,
  };
}
