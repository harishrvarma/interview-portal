import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/question-policies";
const LIST_URL = "/question-policies/list";

export function useQuestionPolicy({ defaultSortBy = 'policy_id', defaultSortDir = 'DESC', isCreate = true } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "question_policy_form",
    routeName: "question-policies",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();

  const { setFilterValues, doFetch, itemsPerPage, orderBy, sortOrder } = core;

  const fetchInitialData = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const initialFilters = {};
    let hasParams = false;

    if (params.has("policy_id")) {
      initialFilters.policy_id = params.get("policy_id").split(",");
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

  const [policyDetail, setPolicyDetail] = useState(null);
  const [initialFormData, setInitialFormData] = useState({});
  const [difficultyOptions, setDifficultyOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [policySections, setPolicySections] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Fetch dropdown options
  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.difficultyOptions) setDifficultyOptions(res.data.difficultyOptions);
      if (res.data?.categoryOptions)   setCategoryOptions(res.data.categoryOptions);
      if (res.data?.typeOptions)       setTypeOptions(res.data.typeOptions);
      if (res.data?.designationOptions) setDesignationOptions(res.data.designationOptions);
      if (res.data?.statusOptions)     setStatusOptions(res.data.statusOptions);

      const defaultData = {
        title: "",
        description: "",
        total_marks: "",
        duration_minutes: "",
        difficulty_level: "",
        designation_id: "",
        is_active: "1"
      };
      core.setFormData(prev => ({
        ...defaultData,
        ...prev
      }));
      setInitialFormData(prev => Object.keys(prev).length === 0 ? defaultData : prev);
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash]);

  // Fetch single policy tab data
  const fetchPolicyTab = useCallback(async (encryptedId, tabName) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/${tabName}`);

      if (tabName === "info") {
        const { policy } = res.data;
        setPolicyDetail(policy);
        const mappedData = {
          title: policy.title || "",
          description: policy.description || "",
          total_marks: policy.total_marks != null ? String(policy.total_marks) : "",
          duration_minutes: policy.duration_minutes != null ? String(policy.duration_minutes) : "",
          difficulty_level: policy.difficulty_level || (policy.difficulty_status_id != null ? String(policy.difficulty_status_id) : ""),
          designation_id: policy.designation_id != null ? String(policy.designation_id) : "",
          is_active: policy.is_active != null ? String(policy.is_active) : "1"
        };
        core.setFormData(mappedData);
        setInitialFormData(mappedData);
      } else if (tabName === "rule") {
        const { sections } = res.data;
        setPolicySections(sections || []);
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
      if (!formData.title?.trim()) {
        errs.title = "Policy Title is required.";
      }
      if (!formData.total_marks || parseFloat(formData.total_marks) <= 0) {
        errs.total_marks = "Total Marks is required and must be greater than 0.";
      }
      if (!formData.difficulty_level) {
        errs.difficulty_level = "Difficulty Status is required.";
      }
      if (!formData.duration_minutes) {
        errs.duration_minutes = "Duration (Minutes) is required.";
      }
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core.setFormErrors]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  // Save Policy Info
  const savePolicyInfo = useCallback(async (e, encryptedId, onSuccess) => {
    if (e && e.preventDefault) e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData, "info")) return;

    const payload = {
      ...formData,
      difficulty_status_id: formData.difficulty_level ? parseInt(formData.difficulty_level, 10) : null,
      total_marks: formData.total_marks !== "" && formData.total_marks != null ? parseFloat(formData.total_marks) : null,
      duration_minutes: formData.duration_minutes !== "" && formData.duration_minutes != null ? parseInt(formData.duration_minutes, 10) : null,
      is_active: formData.is_active !== undefined ? parseInt(formData.is_active, 10) : 1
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
      showFlash("success", res.message || "Question policy saved successfully.");
      setInitialFormData(formData);
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [showFlash, validateForm]);

  // Save Policy Rule
  const savePolicyRule = useCallback(async (sectionsPayload, encryptedId, onSuccess) => {
    // Validate sections rules, uniqueness across sections, and fixed time duration requirement
    const policyRuleMap = new Map();

    for (let sIdx = 0; sIdx < (sectionsPayload || []).length; sIdx++) {
      const sec = sectionsPayload[sIdx];
      const secName = sec.name?.trim() || `Section ${String.fromCharCode(65 + sIdx)}`;

      if (!sec.rules || sec.rules.length === 0) {
        showFlash("error", `At least one rule must be added for section '${secName}'.`);
        return;
      }
      if (Number(sec.fixed_time) === 1) {
        const mins = sec.max_allowed_minutes !== "" && sec.max_allowed_minutes != null ? parseInt(sec.max_allowed_minutes, 10) : null;
        if (!mins || mins <= 0) {
          showFlash("error", `Duration (Min) is required when Fixed Time is set to Yes for section '${secName}'.`);
          return;
        }
      }

      for (const r of (sec.rules || [])) {
        const catId = r.category_id ? String(r.category_id) : "";
        const typeId = r.question_type_id ? String(r.question_type_id) : "";
        const diffId = r.difficulty_status_id ? String(r.difficulty_status_id) : "any";

        const comboKey = `${catId}_${typeId}_${diffId}`;
        if (policyRuleMap.has(comboKey)) {
          const existingSecName = policyRuleMap.get(comboKey);
          if (existingSecName === secName) {
            showFlash("error", `Duplicate rule combination (Category, Question Type, and Difficulty Status) found in '${secName}'. Each rule must be unique.`);
          } else {
            showFlash("error", `The same rule combination (Category, Question Type, and Difficulty Status) is already defined in '${existingSecName}'. Each rule must be unique across all sections.`);
          }
          return;
        }
        policyRuleMap.set(comboKey, secName);
      }
    }

    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/rule`, {
        method: "PUT",
        body: { sections: sectionsPayload }
      });
      showFlash("success", res.message || "Question policy rules saved successfully.");
      if (res.data?.sections) {
        setPolicySections(res.data.sections);
      }
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [showFlash]);

  const isInfoDirty = useCallback(() => {
    const keys = Object.keys(initialFormData);
    if (keys.length === 0) return false;
    return keys.some(key => {
      const initVal = initialFormData[key] ?? "";
      const currVal = core.formData[key] ?? "";
      return String(initVal) !== String(currVal);
    });
  }, [initialFormData, core.formData]);

  return {
    ...core,
    fetchInitialData,
    policyDetail,
    difficultyOptions,
    categoryOptions,
    typeOptions,
    designationOptions,
    statusOptions,
    policySections,
    setPolicySections,
    submitting,
    fetchFormOptions,
    fetchPolicyTab,
    validateForm,
    savePolicyInfo,
    savePolicyRule,
    isInfoDirty
  };
}
