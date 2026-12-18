import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

const BASE_URL = "/assessments";
const LIST_URL = "/assessments/list";

export function useAssessment({ defaultSortBy = 'assessment_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_form",
    routeName: "assessment",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();

  const { setFilterValues, doFetch, itemsPerPage, orderBy, sortOrder } = core;

  const fetchInitialData = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const initialFilters = {};
    let hasParams = false;

    if (params.has("assessment_id")) {
      initialFilters.assessment_id = params.get("assessment_id").split(",");
      hasParams = true;
    }

    if (hasParams) {
      setFilterValues(initialFilters);
      await doFetch({
        page: 1,
        perPage: itemsPerPage,
        sortBy: orderBy,
        sortDir: sortOrder,
        filters: initialFilters
      }, false);
    } else {
      await core.fetchInitialData();
    }
  }, [core, doFetch, setFilterValues, itemsPerPage, orderBy, sortOrder]);

  // Tab options states
  const [templateOptions, setTemplateOptions] = useState([]);
  const [allStatusOptions, setAllStatusOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [adminOptions, setAdminOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [registrationOptions, setRegistrationOptions] = useState([]);

  // Mapping options states
  const [collegeOptions, setCollegeOptions] = useState([]);
  const [courseOptions, setCourseOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);

  const [apiLoading, setApiLoading] = useState(false);

  // ── Fetch all options for forms ─────────────────────────
  const fetchFormOptions = useCallback(async () => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/options`);
      const data = res.data || {};
      setTemplateOptions(data.templateOptions || []);
      setAllStatusOptions(data.statusOptions || []);
      setStatusOptions(data.statusOptions || []);
      setAdminOptions(data.adminOptions || []);
      setCategoryOptions(data.categoryOptions || []);
      setDesignationOptions(data.designationOptions || []);
      setTypeOptions(data.typeOptions || []);
      setRegistrationOptions(data.registrationOptions || []);
      setCollegeOptions(data.collegeOptions || []);
      return data;
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Fetch dynamic course options ────────────────────────
  const fetchCoursesForColleges = useCallback(async (collegeIds) => {
    if (!collegeIds || collegeIds.length === 0) {
      setCourseOptions([]);
      setBranchOptions([]);
      return;
    }
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/relations?college_ids=${collegeIds.join(",")}`);
      setCourseOptions(res.data?.courses || []);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Fetch dynamic branch options ────────────────────────
  const fetchBranchesForCollegesAndCourses = useCallback(async (collegeIds, courseIds) => {
    if (!collegeIds || collegeIds.length === 0 || !courseIds || courseIds.length === 0) {
      setBranchOptions([]);
      return;
    }
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/relations?college_ids=${collegeIds.join(",")}&course_ids=${courseIds.join(",")}`);
      setBranchOptions(res.data?.branches || []);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Fetch tab details (info / mapping) ──────────────────
  const fetchTabDetails = useCallback(async (encryptedId, tabName) => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/${tabName}`);
      return res.data;
    } catch (err) {
      showFlash("error", err.message);
      return null;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Generate unique URL key ────────────────────────────
  const generateUrlKey = useCallback(async () => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/generate-url-key`);
      return res.data?.url_key || null;
    } catch (err) {
      showFlash('error', err.message);
      return null;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Generate unique Paper URL key ─────────────────────
  const generatePaperUrlKey = useCallback(async () => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/papers/generate-url-key`);
      return res.data?.url_key || null;
    } catch (err) {
      showFlash('error', err.message);
      return null;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Save Assessment (Create) ─────────────────────────────
  const saveAssessment = useCallback(async (formData, onSuccess) => {
    try {
      setApiLoading(true);
      const res = await callApi(BASE_URL, {
        method: "POST",
        body: formData
      });
      showFlash("success", res.message || "Drive created successfully.");
      onSuccess?.(res.data);
      return res.data;
    } catch (err) {
      throw err;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Update Assessment Tab (Edit) ──────────────────────────
  const updateAssessmentTab = useCallback(async (encryptedId, tabName, formData, onSuccess) => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/${tabName}`, {
        method: "PUT",
        body: formData
      });
      showFlash("success", res.message || "Drive details saved successfully.");
      onSuccess?.(res);
      return true;
    } catch (err) {
      throw err;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Map Question Paper (Instant DB Save) ────────────────────
  const mapPaper = useCallback(async (encryptedId, paperId) => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/papers/map`, {
        method: "POST",
        body: { paper_id: paperId }
      });
      showFlash("success", res.message || "Paper mapped successfully.");
      return res.data;
    } catch (err) {
      showFlash("error", err.message);
      return null;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  // ── Unmap Question Paper (Instant DB Delete) ──────────────────
  const unmapPaper = useCallback(async (encryptedId, paperId) => {
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/papers/${paperId}`, {
        method: "DELETE"
      });
      showFlash("success", res.message || "Paper unmapped successfully.");
      return true;
    } catch (err) {
      showFlash("error", err.message);
      return false;
    } finally {
      setApiLoading(false);
    }
  }, [showFlash]);

  const validateTab = useCallback((tabName, formData, isCreate, mappingLoaded, registrationEndAt = null) => {
    const errs = {};
    if (tabName === "info") {
      if (!formData.assessment_code?.trim()) {
        errs.assessment_code = "Drive code is required.";
      }
      if (!formData.title?.trim()) {
        errs.title = "Title is required.";
      }

      // Registration fields are always required
      const regRequired = true;
      if (regRequired) {
        if (!formData.registration_url_key?.trim()) {
          errs.registration_url_key = "Registration URL Key is required.";
        }
        if (!formData.registration_start_at) {
          errs.registration_start_at = "Registration Start At is required.";
        }
        if (!formData.registration_end_at) {
          errs.registration_end_at = "Registration End At is required.";
        }
      }

      // Designation and technology validation
      if (!formData.designation_ids || !formData.designation_ids.length) {
        errs.designation_ids = "At least one designation is required.";
      } else {
        const hasTechnical = formData.designation_ids.some((selId) => {
          const opt = designationOptions?.find((d) => String(d.value) === String(selId));
          return opt?.is_technical === 1;
        });
        if (hasTechnical && (!formData.category_ids || !formData.category_ids.length)) {
          errs.category_ids = "Technology is required for technical designations.";
        }
      }

      // Compare dates only if both are present
      if (formData.registration_start_at && formData.registration_end_at) {
        if (new Date(formData.registration_start_at) >= new Date(formData.registration_end_at)) {
          errs.registration_start_at = "Registration Start must be before Registration End.";
          errs.registration_end_at = "Registration Start must be before Registration End.";
        }
      }

      // College/Course/Branch validation
      if (!formData.college_ids || !formData.college_ids.length) {
        errs.college_ids = "Please select a college.";
      }
      if (!formData.course_ids || !formData.course_ids.length) {
        errs.course_ids = "Please select at least one course.";
      }
      if (!formData.branch_ids || !formData.branch_ids.length) {
        errs.branch_ids = "Please select at least one branch.";
      }
    }

    if (tabName === "papers") {
      if (!formData.papers || formData.papers.length === 0) {
        showFlash("error", "You have not mapped any Question paper to Drive, please links some paper to save.");
        return false;
      }
      formData.papers.forEach((paper) => {
        if (!paper.url_key || !paper.url_key.trim()) {
          errs[`papers_${paper.paper_id}_url_key`] = `URL Key is required for paper "${paper.title}".`;
        } else if (paper.url_key.trim().length !== 16) {
          errs[`papers_${paper.paper_id}_url_key`] = `URL Key must be exactly 16 characters for paper "${paper.title}".`;
        }
        if (paper.passing_percentage != null && (isNaN(paper.passing_percentage) || Number(paper.passing_percentage) < 0 || Number(paper.passing_percentage) > 100)) {
          errs[`papers_${paper.paper_id}_passing_percentage`] = `Passing % must be between 0 and 100.`;
        }
        if (paper.negative_mark_percentage != null && (isNaN(paper.negative_mark_percentage) || Number(paper.negative_mark_percentage) < 0 || Number(paper.negative_mark_percentage) > 100)) {
          errs[`papers_${paper.paper_id}_negative_mark_percentage`] = `Negative mark % must be between 0 and 100.`;
        }
        if (!paper.exam_date) {
          errs[`papers_${paper.paper_id}_exam_date`] = `Exam Date is required for paper "${paper.title}".`;
        }
        if (!paper.exam_start_time) {
          errs[`papers_${paper.paper_id}_exam_start_time`] = `Start Time is required for paper "${paper.title}".`;
        }
        if (!paper.exam_end_time) {
          errs[`papers_${paper.paper_id}_exam_end_time`] = `End Time is required for paper "${paper.title}".`;
        }
        if (paper.exam_start_time && paper.exam_end_time) {
          if (paper.exam_start_time >= paper.exam_end_time) {
            errs[`papers_${paper.paper_id}_exam_end_time`] = `End Time must be after Start Time.`;
          } else {
            const [startH, startM] = paper.exam_start_time.split(':').map(Number);
            const [endH, endM] = paper.exam_end_time.split(':').map(Number);
            const duration = (endH * 60 + endM) - (startH * 60 + startM);
            const paperDuration = paper.duration_minutes || 0;
            if (duration < paperDuration) {
              errs[`papers_${paper.paper_id}_exam_end_time`] = `Assessment paper timing duration (${duration} minutes) must be greater than or equal to the question paper total duration (${paperDuration} minutes).`;
            }
          }
        }
      });
    }

    core.setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      showFlash("error", "Please fix validation errors before saving.");
      return false;
    }
    return true;
  }, [designationOptions, showFlash, core.setFormErrors]);

  const filterStatusOptions = useCallback((currentStatusId, customOptions = null) => {
    setAllStatusOptions(prev => {
      const source = customOptions || prev;
      const currentStatus = source.find(s => Number(s.value) === Number(currentStatusId));
      if (currentStatus && Array.isArray(currentStatus.next_status_ids) && currentStatus.next_status_ids.length > 0) {
        const allowed = new Set(currentStatus.next_status_ids.map(Number));
        setStatusOptions(source.map(s => ({
          ...s,
          disabled: !allowed.has(Number(s.value)) && Number(s.value) !== Number(currentStatusId)
        })));
      } else {
        setStatusOptions(source.map(s => ({ ...s, disabled: false })));
      }
      return prev;
    });
  }, []);

  return {
    ...core,
    fetchInitialData,
    apiLoading,
    templateOptions,
    statusOptions,
    adminOptions,
    categoryOptions,
    designationOptions,
    typeOptions,
    registrationOptions,
    collegeOptions,
    courseOptions,
    branchOptions,
    setCourseOptions,
     setBranchOptions,
    fetchFormOptions,
    filterStatusOptions,
    fetchCoursesForColleges,
    fetchBranchesForCollegesAndCourses,
    fetchTabDetails,
    saveAssessment,
    updateAssessmentTab,
    mapPaper,
    unmapPaper,
    generateUrlKey,
    generatePaperUrlKey,
    validateTab,
    getTimeOptions,
    getDynamicStatus,
    formatDatetimeLocal,
    combineDateTime,
    extractTime,
    copyToClipboard,
    formatTimeToAMPM
  };
}

import { formatDatetimeLocal, combineDateTime, extractTime, formatTimeToAMPM } from "@/utils/dateTimeHelpers";
export { formatDatetimeLocal, combineDateTime, extractTime, formatTimeToAMPM };

export function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  } else {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return Promise.resolve();
    } catch (err) {
      document.body.removeChild(textArea);
      return Promise.reject(err);
    }
  }
}

export function getTimeOptions() {
  const options = [];
  for (let hour = 9; hour <= 21; hour++) {
    for (let min of ["00", "30"]) {
      if (hour === 21 && min === "30") break; // stop at 9:00 PM (21:00)
      const labelHour = hour > 12 ? hour - 12 : hour;
      const ampm = hour >= 12 ? "PM" : "AM";
      const timeVal = `${String(hour).padStart(2, "0")}:${min}:00`;
      const timeLabel = `${labelHour}:${min} ${ampm}`;
      options.push({ value: timeVal, label: timeLabel });
    }
  }
  return options;
}

export function getDynamicStatus(paper) {
  if (!paper) return "Not scheduled";
  if (Number(paper.is_active) === 0) {
    return "Inactive";
  }
  const { exam_date, exam_start_time, exam_end_time } = paper;
  if (!exam_date || !exam_start_time || !exam_end_time) {
    return "Not scheduled";
  }
  const now = new Date();
  const start = new Date(`${exam_date}T${exam_start_time}`);
  const end = new Date(`${exam_date}T${exam_end_time}`);
  if (start > now) {
    return "Scheduled";
  } else if (end < now) {
    return "Closed";
  } else {
    return "Live";
  }
}



