import { useState, useCallback, useRef, useEffect } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/questions";
const LIST_URL = "/questions/list";

const generateRandomQuestionCode = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `QUE${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
};

export function useQuestion({ defaultSortBy = 'question_id', defaultSortDir = 'DESC', isCreate = true, recordId = null } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "question_form",
    routeName: "questions",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();

  const [questionDetail, setQuestionDetail] = useState(null);
  const [questionOptions, setQuestionOptions] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [initialFormData, setInitialFormData] = useState({});
  const [initialOptions, setInitialOptions] = useState(null);
  const [initialTestCases, setInitialTestCases] = useState(null);
  
  const [typeOptions, setTypeOptions] = useState([]);
  const [allStatusOptions, setAllStatusOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [tagOptions, setTagOptions] = useState([]);
  const [difficultyOptions, setDifficultyOptions] = useState([]);
  const [executionEnvironmentOptions, setExecutionEnvironmentOptions] = useState([]);
  const [sourceOptions, setSourceOptions] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [isCustomCode, setIsCustomCode] = useState(false);
  const [codeChecking, setCodeChecking] = useState(false);
  const [existingCodes, setExistingCodes] = useState([]);

  // Fetch all existing codes from DB to perform instant client-side checks
  const fetchExistingCodes = useCallback(async () => {
    try {
      setCodeChecking(true);
      const res = await callApi(`${BASE_URL}/existing-codes`);
      if (res.data) {
        setExistingCodes(res.data);
      }
    } catch (err) {
      console.error("Error fetching existing codes:", err);
    } finally {
      setCodeChecking(false);
    }
  }, []);

  const handleCustomCodeToggle = useCallback((val) => {
    setIsCustomCode(val);
    if (val) {
      fetchExistingCodes();
    } else {
      core.setFormData(prev => ({
        ...prev,
        question_code: isCreate ? generateRandomQuestionCode() : initialFormData.question_code
      }));
      core.setFormErrors(prev => {
        const { question_code, ...rest } = prev;
        return rest;
      });
    }
  }, [isCreate, initialFormData.question_code, core, fetchExistingCodes]);

  // Instant local uniqueness check
  useEffect(() => {
    const code = core.formData.question_code;
    if (!isCustomCode || !code || code.trim() === "") {
      core.setFormErrors(prev => {
        const { question_code, ...rest } = prev;
        return rest;
      });
      return;
    }

    if (!isCreate && code.trim() === initialFormData.question_code) {
      core.setFormErrors(prev => {
        const { question_code, ...rest } = prev;
        return rest;
      });
      return;
    }

    const normalizedCode = code.trim().toLowerCase();
    const currentId = questionDetail?.question_id;

    const isDuplicate = existingCodes.some(item => {
      if (currentId && Number(item.id) === Number(currentId)) {
        return false;
      }
      return item.code.trim().toLowerCase() === normalizedCode;
    });

    if (isDuplicate) {
      core.setFormErrors(prev => ({
        ...prev,
        question_code: "Question code already exists."
      }));
    } else {
      core.setFormErrors(prev => {
        const { question_code, ...rest } = prev;
        return rest;
      });
    }
  }, [core.formData.question_code, isCustomCode, isCreate, initialFormData.question_code, existingCodes, questionDetail]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  // Helper to compute allowed status options based on state transitions
  const computeStatusOptions = useCallback((allStatuses, currentStatusId) => {
    if (!Array.isArray(allStatuses) || allStatuses.length === 0) return [];
    const targetStatusId = currentStatusId != null ? Number(currentStatusId) : null;
    const currentStatus = allStatuses.find(s => Number(s.value) === targetStatusId);

    if (currentStatus && Array.isArray(currentStatus.next_status_ids) && currentStatus.next_status_ids.length > 0) {
      const allowed = new Set(currentStatus.next_status_ids.map(Number));
      return allStatuses.map(s => ({
        ...s,
        disabled: !allowed.has(Number(s.value)) && Number(s.value) !== targetStatusId
      }));
    }
    return allStatuses.map(s => ({ ...s, disabled: false }));
  }, []);

  // Reactively update statusOptions whenever allStatusOptions or current status_id changes
  useEffect(() => {
    if (allStatusOptions.length > 0) {
      const currentStatusId = core.formData.status_id;
      setStatusOptions(computeStatusOptions(allStatusOptions, currentStatusId));
    }
  }, [allStatusOptions, core.formData.status_id, computeStatusOptions]);

  // ── Fetch dropdown options ─────────────────────────────
  const fetchFormOptions = useCallback(async () => {
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data?.typeOptions)       setTypeOptions(res.data.typeOptions);
      if (res.data?.statusOptions) {
        setAllStatusOptions(res.data.statusOptions);
        setStatusOptions(computeStatusOptions(res.data.statusOptions, core.formData.status_id));
      }
      if (res.data?.categoryOptions)   setCategoryOptions(res.data.categoryOptions);
      if (res.data?.tagOptions)        setTagOptions(res.data.tagOptions);
      if (res.data?.difficultyOptions) setDifficultyOptions(res.data.difficultyOptions);
      let defaultSourceId = "";
      if (res.data?.sourceOptions) {
        setSourceOptions(res.data.sourceOptions);
        const manualOpt = res.data.sourceOptions.find(s => s.name?.toLowerCase() === "manual" || s.label?.toLowerCase() === "manual" || s.label?.toLowerCase().includes("manual"));
        if (manualOpt) defaultSourceId = String(manualOpt.value);
      }
      if (res.data?.executionEnvironmentOptions) setExecutionEnvironmentOptions(res.data.executionEnvironmentOptions);

      // Bootstrap form data defaults for create mode only if empty
      if (isCreate) {
        core.setFormData(prev => {
          if (prev.question_code) return prev;
          const defaultData = {
            question_code: generateRandomQuestionCode(),
            question_text: "",
            instruction_text: "",
            answer_explanation: "",
            question_type_id: "1",
            difficulty_level: "1",
            status_id: "1",
            source_id: defaultSourceId,
            source_primary_id: "",
            category_id: [],
            hasOptions: false,
            isAssigned: false,
            answer_text: "",
            config_json: {
              function_name: "solve",
              parameters: [],
              return_type: "integer"
            },
            execution_environments: []
          };
          setInitialFormData(defaultData);
          return defaultData;
        });
      }
    } catch (err) {
      showFlash("error", err.message);
    }
  }, [showFlash, isCreate, core.formData.status_id, computeStatusOptions]);

  // ── Fetch single question tab data ─────────────────────
  const fetchQuestionTab = useCallback(async (encryptedId, tabName) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/${tabName}`);

      if (tabName === "info") {
        const { question, hasOptions, isAssigned } = res.data;
        setQuestionDetail(question);
        const mappedData = {
          question_code: question.question_code || "",
          question_text: question.question_text || "",
          instruction_text: question.instruction_text || "",
          answer_explanation: question.answer_explanation || "",
          question_type_id: question.question_type_id != null ? String(question.question_type_id) : "",
          difficulty_level: question.difficulty_level != null ? String(question.difficulty_level) : (question.difficulty_status_id != null ? String(question.difficulty_status_id) : "1"),
          status_id: question.status_id != null ? String(question.status_id) : "1",
          source_id: question.source_id != null ? String(question.source_id) : "",
          source_primary_id: question.source_primary_id || "",
          category_id: Array.isArray(question.category_id)
            ? question.category_id.map(String)
            : (question.category_id != null ? [String(question.category_id)] : []),
          hasOptions: !!hasOptions,
          isAssigned: !!isAssigned,
          answer_text: question.answer_text || ""
        };
        core.setFormData(mappedData);
        setInitialFormData(mappedData);
      } else if (tabName === "categories") {
        const { category_id } = res.data;
        const catArr = Array.isArray(category_id)
          ? category_id.map(String)
          : (category_id != null ? [String(category_id)] : []);
        core.setFormData(prev => ({
          ...prev,
          category_id: catArr
        }));
        setInitialFormData(prev => ({
          ...prev,
          category_id: catArr
        }));
      } else if (tabName === "options") {
        const { options } = res.data;
        setQuestionOptions(options || []);
        setInitialOptions(options || []);
      } else if (tabName === "coding") {
        const { testCases, config_json, answer_text, execution_environments } = res.data;
        setTestCases(testCases || []);
        setInitialTestCases(testCases || []);
        const isSqlType = typeOptions.some(opt => opt.code === 'SQL_QUERY' && String(opt.value) === String(formDataRef.current.question_type_id));
        let loadedConfig = config_json || {};
        if (isSqlType) {
          loadedConfig = {
            schema_sql: loadedConfig.schema_sql || "",
            starter_sql: loadedConfig.starter_sql || "",
            order_matters: loadedConfig.order_matters !== undefined ? Boolean(loadedConfig.order_matters) : false,
            check_column_names: loadedConfig.check_column_names !== undefined ? Boolean(loadedConfig.check_column_names) : false
          };
        } else {
          loadedConfig = {
            function_name: "solve",
            parameters: [],
            return_type: "integer",
            ...loadedConfig,
            function_name: loadedConfig.function_name || "solve"
          };
        }
        core.setFormData(prev => ({
          ...prev,
          config_json: loadedConfig,
          answer_text: answer_text || "",
          execution_environments: execution_environments || []
        }));
        setInitialFormData(prev => ({
          ...prev,
          config_json: loadedConfig,
          answer_text: answer_text || "",
          execution_environments: execution_environments || []
        }));
      }
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [showFlash, typeOptions]);

  // ── Validation ────────────────────────────────────────────
  const validateForm = useCallback((formData, tabName = "info") => {
    const errs = {};
    const isCodingType = typeOptions.some(opt => opt.code === 'CODING' && String(opt.value) === String(formData.question_type_id));
    const isSqlType = typeOptions.some(opt => opt.code === 'SQL_QUERY' && String(opt.value) === String(formData.question_type_id));

    if (tabName === "info") {
      if (!formData.question_code?.trim()) {
        errs.question_code = "Question code is required.";
      } else if (core.formErrors.question_code) {
        errs.question_code = core.formErrors.question_code;
      }
      if (!formData.question_text?.trim()) {
        errs.question_text = "Question text is required.";
      } else if (formData.question_text.length > 16777215) {
        errs.question_text = "Question text is too large to be stored in the database. Please reduce the size of pasted images.";
      } else {
        const regex = /data:image\/[^;]+;base64,([A-Za-z0-9+/=\s]+)/g;
        let match;
        while ((match = regex.exec(formData.question_text)) !== null) {
          const base64Data = match[1].replace(/\s/g, '');
          const sizeInBytes = Math.ceil(base64Data.length * 0.75);
          if (sizeInBytes > 2 * 1024 * 1024) {
            errs.question_text = `Pasted image size (${Math.round(sizeInBytes / 1024)} KB) exceeds the limit of 2 MB.`;
            break;
          }
        }
      }
      if (!formData.question_type_id) {
        errs.question_type_id = "Question type is required.";
      }
      if (!formData.difficulty_level) {
        errs.difficulty_level = "Difficulty Status is required.";
      }
      if (!formData.status_id) {
        errs.status_id = "Status is required.";
      } else {
        const selectedStatus = statusOptions.find(s => String(s.value) === String(formData.status_id));
        if (selectedStatus && selectedStatus.is_selectable === 1) {
          if (isCreate) {
            errs.status_id = "New questions cannot be saved in a selectable status directly. Please save the question as Draft first, configure options, and then set the status.";
          } else {
            if (!isCodingType && !isSqlType) {
              if (!formData.hasOptions && (!questionOptions || questionOptions.length === 0)) {
                errs.status_id = "Cannot set status to selectable because no options are added to this question.";
              }
            } else if (initialTestCases !== null) {
              const hasVisible = testCases && testCases.some(tc => Number(tc.is_hidden) === 0);
              const hasHidden = testCases && testCases.some(tc => Number(tc.is_hidden) === 1);
              if (isCodingType) {
                const configJson = formData.config_json || {};
                const configArguments = configJson.arguments || configJson.parameters || [];
                if (!hasVisible || !hasHidden || configArguments.length === 0) {
                  errs.status_id = "Cannot set status to selectable because coding questions require at least one visible test case, one hidden test case, and a non-empty argument list.";
                }
              } else if (isSqlType) {
                if (!hasVisible || !hasHidden) {
                  errs.status_id = "Cannot set status to selectable because SQL query questions require at least one visible test case and one hidden test case.";
                }
              }
            }
          }
        }
      }
      if (!Array.isArray(formData.category_id) || formData.category_id.length === 0) {
        errs.category_id = "Category is required.";
      }
      if (!formData.source_id) {
        const manualOpt = sourceOptions.find(s => s.name?.toLowerCase() === "manual" || s.label?.toLowerCase() === "manual" || s.label?.toLowerCase().includes("manual"));
        if (manualOpt) {
          formData.source_id = String(manualOpt.value);
        } else {
          errs.source_id = "Question Source is required.";
        }
      }
    } else if (tabName === "coding") {
      if (isSqlType) {
        if (!formData.config_json?.schema_sql?.trim()) {
          errs.schema_sql = "Schema SQL (DDL) is required.";
        }
      }

      const selectedStatus = statusOptions.find(s => String(s.value) === String(formData.status_id));
      if (selectedStatus && selectedStatus.is_selectable === 1) {
        const hasVisible = testCases && testCases.some(tc => Number(tc.is_hidden) === 0);
        const hasHidden = testCases && testCases.some(tc => Number(tc.is_hidden) === 1);
        if (isSqlType) {
          if (!hasVisible || !hasHidden) {
            errs.testCases = "Cannot set status to selectable because SQL query questions require at least one visible test case and one hidden test case.";
          }
        } else {
          if (!hasVisible || !hasHidden) {
            errs.testCases = "At least one visible and one hidden test case are required.";
          }
        }
      }

      if (!isSqlType) {
        const configJson = formData.config_json || {};
        const configArguments = configJson.arguments || configJson.parameters || [];
        if (configArguments.length === 0) {
          errs.config_json = "Argument list should be non-empty.";
        } else {
          const numArguments = configArguments.length;
          for (let i = 0; i < (testCases || []).length; i++) {
            const tc = testCases[i];
            const inputs = tc.input_data ? tc.input_data.split('\n') : [];
            if (inputs.length !== numArguments) {
              errs.testCases = `Test Case #${i + 1} input count (${inputs.length}) does not match the argument list count (${numArguments}).`;
              break;
            }
          }
        }
      }
    }

    core.setFormErrors(errs);
    return { valid: Object.keys(errs).length === 0, errs };
  }, [core.setFormErrors, statusOptions, isCreate, questionOptions, typeOptions, testCases, sourceOptions]);

  // Helper to check if Info tab is dirty
  const isInfoDirty = useCallback(() => {
    for (const key of Object.keys(initialFormData)) {
      if (key === "category_id" || key === "tag_id") continue;
      const v1 = initialFormData[key];
      const v2 = core.formData[key];
      // Array comparison (for tag_id)
      if (Array.isArray(v1) || Array.isArray(v2)) {
        const a1 = (Array.isArray(v1) ? v1 : []).map(String).sort();
        const a2 = (Array.isArray(v2) ? v2 : []).map(String).sort();
        if (a1.length !== a2.length || a1.some((v, i) => v !== a2[i])) return true;
        continue;
      }
      const val1 = v1 == null ? "" : String(v1);
      const val2 = v2 == null ? "" : String(v2);
      if (val1 !== val2) {
        return true;
      }
    }
    return false;
  }, [initialFormData, core.formData]);

  // Helper to check if Categories tab is dirty
  const isCategoriesDirty = useCallback(() => {
    const c1 = (Array.isArray(initialFormData.category_id) ? initialFormData.category_id : []).map(String).sort();
    const c2 = (Array.isArray(core.formData.category_id)   ? core.formData.category_id   : []).map(String).sort();
    if (c1.length !== c2.length || c1.some((v, i) => v !== c2[i])) return true;

    const t1 = (Array.isArray(initialFormData.tag_id) ? initialFormData.tag_id : []).map(String).sort();
    const t2 = (Array.isArray(core.formData.tag_id) ? core.formData.tag_id : []).map(String).sort();
    if (t1.length !== t2.length || t1.some((v, i) => v !== t2[i])) return true;

    return false;
  }, [initialFormData, core.formData]);

  // Helper to check if Options tab is dirty
  const isOptionsDirty = useCallback(() => {
    if (!initialOptions) return false;
    if (initialOptions.length !== questionOptions.length) return true;
    for (let i = 0; i < initialOptions.length; i++) {
      const opt1 = initialOptions[i];
      const opt2 = questionOptions[i];
      if (String(opt1.option_text || "") !== String(opt2.option_text || "")) return true;
      if (Number(opt1.is_correct || 0) !== Number(opt2.is_correct || 0)) return true;
      if (Number(opt1.position || 0) !== Number(opt2.position || 0)) return true;
      if (opt1.option_id !== opt2.option_id) return true;
    }
    return false;
  }, [initialOptions, questionOptions]);

  // Helper to check if Coding tab is dirty
  const isCodingDirty = useCallback(() => {
    if (initialFormData.answer_text !== core.formData.answer_text) return true;
    if (JSON.stringify(initialFormData.config_json) !== JSON.stringify(core.formData.config_json)) return true;
    if (JSON.stringify([...(initialFormData.execution_environments || [])].sort()) !== JSON.stringify([...(core.formData.execution_environments || [])].sort())) return true;
    if (!initialTestCases) return false;
    if (initialTestCases.length !== testCases.length) return true;
    for (let i = 0; i < initialTestCases.length; i++) {
      const tc1 = initialTestCases[i];
      const tc2 = testCases[i];
      if (String(tc1.input_data || "") !== String(tc2.input_data || "")) return true;
      if (String(tc1.expected_output || "") !== String(tc2.expected_output || "")) return true;
      if (Number(tc1.is_hidden || 0) !== Number(tc2.is_hidden || 0)) return true;
      if (tc1.test_case_id !== tc2.test_case_id) return true;
    }
    return false;
  }, [initialFormData, core.formData, initialTestCases, testCases]);

  // ── Save Question Info (Create/Edit) ───────────────────
  const saveQuestionInfo = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!formData.source_id) {
      const manualOpt = sourceOptions.find(s => s.name?.toLowerCase() === "manual" || s.label?.toLowerCase() === "manual" || s.label?.toLowerCase().includes("manual"));
      if (manualOpt) {
        formData.source_id = String(manualOpt.value);
        core.setFormData(prev => ({ ...prev, source_id: String(manualOpt.value) }));
      }
    }
    if (core.formErrors.question_code) return;
    const { valid, errs } = validateForm(formData, "info");
    if (!valid) {
      return;
    }

    try {
      setSubmitting(true);
      const res = await (encryptedId
        ? callApi(`${BASE_URL}/${encryptedId}/tab/info`, {
            method: "PUT",
            body: formData
          })
        : callApi(BASE_URL, {
            method: "POST",
            body: formData
          }));
      showFlash("success", res.message || "Question info saved successfully.");
      
      const savedQuestion = res.data;
      const updatedFormData = { ...formData };
      if (savedQuestion) {
        if (savedQuestion.source_primary_id) {
          updatedFormData.source_primary_id = savedQuestion.source_primary_id;
        }
        if (savedQuestion.source_id) {
          updatedFormData.source_id = String(savedQuestion.source_id);
        }
      }
      core.setFormData(updatedFormData);
      setInitialFormData(updatedFormData); // RESET DIRTY STATE WITH UPDATED VALUES
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
      if (err.message && (err.message.toLowerCase().includes("already exists") || err.message.toLowerCase().includes("primary id") || err.message.toLowerCase().includes("source"))) {
        core.setFormErrors(prev => ({
          ...prev,
          question_text: err.message,
          source_primary_id: err.message
        }));
      }
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash, sourceOptions, core]);

  // ── Save Question Options (Edit mode only) ──────────────
  const saveQuestionOptions = useCallback(async (e, encryptedId, options, onSuccess) => {
    if (e) e.preventDefault();
    if (!encryptedId) return;

    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/options`, {
        method: "PUT",
        body: { options }
      });
      showFlash("success", res.message || "Question options saved successfully.");
      setInitialOptions(options); // RESET DIRTY STATE
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [showFlash]);

  // ── Save Question Categories (Edit mode only) ───────────
  const saveQuestionCategories = useCallback(async (e, encryptedId, data, onSuccess) => {
    if (e) e.preventDefault();
    if (!encryptedId) return;

    const selectedStatus = statusOptions.find(s => String(s.value) === String(data.status_id));
    const isSelectable = selectedStatus?.is_selectable === 1;
    const errs = {};

    const hasCat = Array.isArray(data.category_id) ? data.category_id.length > 0 : !!data.category_id;
    if (!hasCat) errs.category_id = isSelectable ? "Category is required when status is selectable." : "Category is required.";
    if (isSelectable && (!Array.isArray(data.tag_id) || data.tag_id.length === 0)) errs.tag_id = "At least one tag is required when status is selectable.";

    if (Object.keys(errs).length > 0) {
      core.setFormErrors(errs);
      showFlash("error", Object.values(errs)[0]);
      return;
    }

    core.setFormErrors({});

    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/categories`, {
        method: "PUT",
        body: {
          category_id: data.category_id,
          tag_id: data.tag_id
        }
      });
      showFlash("success", res.message || "Categories & tags saved successfully.");
      setInitialFormData(prev => ({
        ...prev,
        category_id: data.category_id,
        tag_id: data.tag_id
      }));
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [showFlash]);



  // ── Save Question Coding ─────────────────────────────
  const saveQuestionCoding = useCallback(async (e, encryptedId, testCasesList, onSuccess) => {
    if (e) e.preventDefault();
    const formData = formDataRef.current;
    const { valid } = validateForm(formData, "coding");
    if (!valid) return;

    const isSqlType = typeOptions.some(opt => opt.code === 'SQL_QUERY' && String(opt.value) === String(formData.question_type_id));
    let finalConfigJson = formData.config_json;
    if (isSqlType && finalConfigJson) {
      finalConfigJson = {
        schema_sql: finalConfigJson.schema_sql || "",
        starter_sql: finalConfigJson.starter_sql || "",
        order_matters: finalConfigJson.order_matters !== undefined ? Boolean(finalConfigJson.order_matters) : false,
        check_column_names: finalConfigJson.check_column_names !== undefined ? Boolean(finalConfigJson.check_column_names) : false
      };
    } else if (!isSqlType && finalConfigJson) {
      finalConfigJson = {
        ...finalConfigJson,
        function_name: finalConfigJson.function_name?.trim() || "solve"
      };
    }

    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}/tab/coding`, {
        method: "PUT",
        body: {
          answer_text: formData.answer_text,
          config_json: finalConfigJson,
          execution_environments: formData.execution_environments,
          testCases: testCasesList
        }
      });
      showFlash("success", res.message || "Coding configuration saved successfully.");
      setInitialFormData(prev => ({
        ...prev,
        answer_text: formData.answer_text,
        config_json: finalConfigJson,
        execution_environments: formData.execution_environments
      }));
      setInitialTestCases(testCasesList);
      onSuccess?.(res);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }, [validateForm, showFlash, typeOptions]);

  return {
    ...core,
    questionDetail,
    questionOptions,
    setQuestionOptions,
    testCases,
    setTestCases,
    typeOptions,
    statusOptions,
    categoryOptions,
    tagOptions,
    difficultyOptions,
    sourceOptions,
    executionEnvironmentOptions,
    submitting,
    isCustomCode,
    setIsCustomCode,
    handleCustomCodeToggle,
    codeChecking,
    fetchFormOptions,
    fetchQuestionTab,
    validateForm,
    saveQuestionInfo,
    saveQuestionOptions,
    saveQuestionCategories,
    saveQuestionCoding,
    initialOptions,
    setInitialOptions,
    initialTestCases,
    setInitialTestCases,
    isInfoDirty,
    isCategoriesDirty,
    isOptionsDirty,
    isCodingDirty
  };
}
