import { useState, useCallback, useRef, useEffect } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi, ApiError } from "@/lib/api";

const BASE_URL = "/question-papers";
const LIST_URL = "/question-papers/list";

export const generateQuestionPaperCode = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `QPR${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
};

export function useQuestionPaper({ defaultSortBy = 'paper_id', defaultSortDir = 'DESC', isCreate = true } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "question_paper_form",
    routeName: "question-papers",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();

  const { setFilterValues, doFetch, itemsPerPage, orderBy, sortOrder } = core;

  const fetchInitialData = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const initialFilters = {};
    let hasParams = false;

    if (params.has("paper_id")) {
      initialFilters.paper_id = params.get("paper_id").split(",");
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

  const [paperDetail, setPaperDetail] = useState(null);
  const [paperSections, setPaperSections] = useState([]);
  const [initialFormData, setInitialFormData] = useState({});
  const [initialSections, setInitialSections] = useState(null);

  const [designationOptions, setDesignationOptions] = useState([]);
  const [allStatusOptions, setAllStatusOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [policyOptions, setPolicyOptions] = useState([]);
  const [difficultyOptions, setDifficultyOptions] = useState([]);
  const [creationModeOptions, setCreationModeOptions] = useState([]);
  const [paperTypeOptions, setPaperTypeOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [preventQuestionUpdates, setPreventQuestionUpdates] = useState(false);

  // Fetch dropdown options
  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.designationOptions)  setDesignationOptions(res.data.designationOptions);
      if (res.data?.statusOptions) {
        setAllStatusOptions(res.data.statusOptions);
        // On create, show all statuses
        if (isCreate) setStatusOptions(res.data.statusOptions);
      }
      if (res.data?.policyOptions)       setPolicyOptions(res.data.policyOptions);
      if (res.data?.difficultyOptions)   setDifficultyOptions(res.data.difficultyOptions);
      // Bootstrap form data defaults
      const defaultData = {
        code: generateQuestionPaperCode(),
        title: "",
        description: "",
        designation_id: "",
        difficulty_level: "",
        total_marks: "100.00",
        duration_minutes: "120",
        status_id: "1",
        policy_id: "",
        rebuild_paper: 0
      };
      core.setFormData(prev => ({
        ...defaultData,
        ...prev
      }));
      setInitialFormData(prev => Object.keys(prev).length === 0 ? defaultData : prev);
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash, isCreate]);

  // Fetch single paper tab data
  const fetchPaperTab = useCallback(async (encryptedId, tabName) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/${tabName}`);

      if (tabName === "info") {
        const { paper } = res.data;
        setPaperDetail(paper);
        const mappedData = {
          code: paper.code || generateQuestionPaperCode(),
          title: paper.title || "",
          description: paper.description || "",
          designation_id: paper.designation_id != null ? String(paper.designation_id) : "",
          difficulty_level: paper.difficulty_level || "",
          total_marks: paper.total_marks != null ? String(parseInt(paper.total_marks, 10)) : "",
          duration_minutes: paper.duration_minutes != null ? String(parseInt(paper.duration_minutes, 10)) : "",
          status_id: paper.status_id != null ? String(paper.status_id) : "1",
          policy_id: paper.policy_id != null ? String(paper.policy_id) : "",
          rebuild_paper: 0
        };
        core.setFormData(mappedData);
        setInitialFormData(mappedData);
        setAllStatusOptions(prev => {
          const currentStatusId = paper.status_id != null ? Number(paper.status_id) : null;
          const currentStatus = prev.find(s => Number(s.value) === currentStatusId);
          if (currentStatus && Array.isArray(currentStatus.next_status_ids) && currentStatus.next_status_ids.length > 0) {
            const allowed = new Set(currentStatus.next_status_ids.map(Number));
            setStatusOptions(prev.map(s => ({
              ...s,
              disabled: !allowed.has(Number(s.value)) && Number(s.value) !== currentStatusId
            })));
          } else {
            setStatusOptions(prev.map(s => ({ ...s, disabled: false })));
          }
          return prev;
        });
      } else if (tabName === "questions") {
        const { sections, prevent_updates } = res.data;
        setPaperSections(sections || []);
        setInitialSections(sections || []);
        setPreventQuestionUpdates(!!prevent_updates);
      }
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash]);


  // Validation
  const validateForm = useCallback((formData, tabName = "info") => {
    const errs = {};

    if (tabName === "info") {
      if (!formData.code?.trim()) {
        errs.code = "Paper Code is required.";
      }
      if (!formData.title?.trim()) {
        errs.title = "Title is required.";
      }
      if (!formData.designation_id) {
        errs.designation_id = "Designation is required.";
      }
      if (!formData.difficulty_level) {
        errs.difficulty_level = "Difficulty level is required.";
      }
      if (formData.status_id) {
        const selectedStatus = statusOptions.find(s => String(s.value) === String(formData.status_id));
        const isDraftStatus = selectedStatus?.status_code === 'DRAFT' || selectedStatus?.code === 'DRAFT' || String(selectedStatus?.value) === '1' || selectedStatus?.is_default;
        if (selectedStatus && !isDraftStatus) {
          if (isCreate) {
            errs.status_id = "New papers cannot be saved in this status directly. Please save the paper as Draft first, configure sections/questions, and then update the status.";
          } else {
            const isSectionsLoaded = paperSections && paperSections.length > 0;
            const hasQuestions = isSectionsLoaded
              ? paperSections.some(sec => sec.questions && sec.questions.length > 0)
              : (paperDetail?.question_count > 0);

            if (!hasQuestions) {
              errs.status_id = "Cannot save paper in this status because no questions are assigned to this paper.";
            }
          }
        }
      }
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors, statusOptions, isCreate, paperSections, paperDetail]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  // Save Paper Info (Create/Edit)
  const savePaperInfo = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData, "info")) return;

    const payload = {
      ...formData,
      designation_id: formData.designation_id ? parseInt(formData.designation_id, 10) : null,
      total_marks: formData.total_marks !== "" && formData.total_marks != null ? parseInt(formData.total_marks, 10) : null,
      duration_minutes: formData.duration_minutes !== "" && formData.duration_minutes != null ? parseInt(formData.duration_minutes, 10) : null
    };

    try {
      setSubmitting(true);
      const res = await (encryptedId
        ? callApi(`${BASE_URL}/${encryptedId}/tab/info`, {
            method: "PUT",
            body: payload
          })
        : callApi(BASE_URL, {
            method: "POST",
            body: payload
          }));
      showFlash("success", res.message || "Question paper saved successfully.");
      const updatedFormData = { ...formData, rebuild_paper: 0 };
      core.setFormData(updatedFormData);
      setInitialFormData(updatedFormData); // RESET DIRTY STATE
      onSuccess?.(res);
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors before saving.");
      } else {
        showFlash("error", err.message || "An error occurred while saving.");
      }
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash]);

  // Save Paper Questions Mapping (Edit mode only)
  const savePaperQuestions = useCallback(async (e, encryptedId, sections, onSuccess) => {
    if (e) e.preventDefault();
    if (!encryptedId) return;

    // Validate that sections actually exist and manual selections contain questions
    if (!sections || sections.length === 0) {
      showFlash("error", "Please add at least one section.");
      return;
    }

    for (const s of sections) {
      if (!s.name?.trim()) {
        showFlash("error", "Section name cannot be empty.");
        return;
      }
      if (String(s.fixed_time) === "1") {
        const mins = parseInt(s.max_allowed_minutes, 10);
        if (s.max_allowed_minutes === undefined || s.max_allowed_minutes === null || s.max_allowed_minutes === "" || isNaN(mins) || mins <= 0) {
          showFlash("error", `Duration is required and must be greater than 0 for fixed-time section: "${s.name}".`);
          return;
        }
      }
    }

    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/questions`, {
        method: "PUT",
        body: { sections }
      });
      showFlash("success", res.message || "Paper sections and questions saved successfully.");
      setInitialSections(sections); // RESET DIRTY STATE

      onSuccess?.(res);
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors before saving.");
      } else {
        showFlash("error", err.message || "An error occurred while saving.");
      }
    } finally {
      setSubmitting(false);
    }
  }, [showFlash, core.setFormData, setInitialFormData]);

  const isInfoDirty = useCallback(() => {
    for (const key of Object.keys(initialFormData)) {
      const val1 = initialFormData[key] == null ? "" : String(initialFormData[key]);
      const val2 = core.formData[key] == null ? "" : String(core.formData[key]);
      if (val1 !== val2) {
        return true;
      }
    }
    return false;
  }, [initialFormData, core.formData]);

  const isQuestionsDirty = useCallback(() => {
    if (!initialSections) return false;
    // Deep structural comparison
    if (initialSections.length !== paperSections.length) return true;
    for (let i = 0; i < initialSections.length; i++) {
      const sec1 = initialSections[i];
      const sec2 = paperSections[i];
      if (sec1.name !== sec2.name) return true;
      if (sec1.instruction_text !== sec2.instruction_text) return true;
      if (sec1.max_allowed_minutes !== sec2.max_allowed_minutes) return true;

      const q1 = sec1.questions || [];
      const q2 = sec2.questions || [];
      if (q1.length !== q2.length) return true;
      for (let j = 0; j < q1.length; j++) {
        if (q1[j].question_id !== q2[j].question_id) return true;
        if (q1[j].is_required !== q2[j].is_required) return true;
        if (q1[j].assigned_marks !== q2[j].assigned_marks) return true;
      }
    }
    return false;
  }, [initialSections, paperSections]);

  const [policyCompliance, setPolicyCompliance] = useState(null);
  const [showComplianceModal, setShowComplianceModal] = useState(false);
  const [checkingPolicy, setCheckingPolicy] = useState(false);

  const checkPolicyCompliance = useCallback(async (encryptedPolicyId) => {
    if (!encryptedPolicyId) {
      setPolicyCompliance(null);
      setShowComplianceModal(false);
      return null;
    }
    try {
      setCheckingPolicy(true);
      const res = await callApi(`/question-policies/${encryptedPolicyId}/check-availability`);
      setPolicyCompliance(res.data);
      if (!res.data?.is_valid) {
        setShowComplianceModal(true);
      }
      return res.data;
    } catch (err) {
      showFlash("error", err.message);
      return null;
    } finally {
      setCheckingPolicy(false);
    }
  }, [showFlash]);

  return {
    ...core,
    fetchInitialData,
    paperDetail,
    paperSections,
    setPaperSections,
    designationOptions,
    statusOptions,
    policyOptions,
    difficultyOptions,
    submitting,
    preventQuestionUpdates,
    policyCompliance,
    setPolicyCompliance,
    showComplianceModal,
    setShowComplianceModal,
    checkingPolicy,
    checkPolicyCompliance,
    fetchFormOptions,
    fetchPaperTab,
    validateForm,
    savePaperInfo,
    savePaperQuestions,
    isInfoDirty,
    isQuestionsDirty
  };
}
