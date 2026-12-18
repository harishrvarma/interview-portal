import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuestion } from "@/hooks/backend/question/useQuestion";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { encryptValue } from "@/utils/crypto";

const areTestCasesEqual = (tc1, tc2) => {
  if (tc1 === tc2) return true;
  if (!tc1 || !tc2) return false;
  if (tc1.length !== tc2.length) return false;
  for (let i = 0; i < tc1.length; i++) {
    const t1 = tc1[i];
    const t2 = tc2[i];
    if ((t1.input_data || "") !== (t2.input_data || "")) return false;
    if ((t1.expected_output || "") !== (t2.expected_output || "")) return false;
    if (Number(t1.is_hidden || 0) !== Number(t2.is_hidden || 0)) return false;
  }
  return true;
};

export default function QuestionForm({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange,
  registerCloseHandler
}) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : routeId;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);

  const [activeTab, setActiveTab] = useState("question_info");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const fetchedTabsRef = useRef({});

  const [lastPassedCode, setLastPassedCode] = useState(null);
  const [lastPassedConfig, setLastPassedConfig] = useState(null);
  const [lastPassedLang, setLastPassedLang] = useState(null);
  const [lastPassedTestCases, setLastPassedTestCases] = useState(null);

  const {
    formData, formErrors, submitting, loading,
    typeOptions, statusOptions, categoryOptions, tagOptions, difficultyOptions, sourceOptions, executionEnvironmentOptions,
    questionOptions, setQuestionOptions,
    testCases, setTestCases,
    handleInputChange,
    fetchFormOptions, fetchQuestionTab,
    saveQuestionInfo, saveQuestionOptions, saveQuestionCategories, saveQuestionCoding,
    initialOptions, setInitialOptions,
    initialTestCases, setInitialTestCases,
    isInfoDirty, isCategoriesDirty, isOptionsDirty, isCodingDirty,
    isCustomCode, setIsCustomCode, handleCustomCodeToggle, codeChecking
  } = useQuestion({ isCreate, recordId: id });

  const isCodingType = typeOptions?.some(opt => opt.code === 'CODING' && String(opt.value) === String(formData?.question_type_id)) || false;
  const isSqlType = typeOptions?.some(opt => opt.code === 'SQL_QUERY' && String(opt.value) === String(formData?.question_type_id)) || false;

  useEffect(() => {
    if (formData?.answer_text && !lastPassedCode) {
      setLastPassedCode(formData.answer_text);
      setLastPassedConfig(formData.config_json);
      setLastPassedLang(formData.config_json?.answer_language);
    }
  }, [formData?.answer_text]);

  useEffect(() => {
    if (initialTestCases && !lastPassedTestCases) {
      setLastPassedTestCases(initialTestCases);
    }
  }, [initialTestCases, lastPassedTestCases]);

  useEffect(() => {
    fetchFormOptions();
  }, [fetchFormOptions]);

  useEffect(() => {
    fetchedTabsRef.current = {};
  }, [id]);

  useEffect(() => {
    if (!isCreate && id) {
      let tabName = "info";
      if (activeTab === "question_options") tabName = "options";
      else if (activeTab === "question_coding" || activeTab === "question_sql") tabName = "coding";

      // Only fetch tab data once per session to avoid wiping unsaved changes
      if (fetchedTabsRef.current[tabName]) return;

      fetchedTabsRef.current[tabName] = true;
      fetchQuestionTab(id, tabName);
    }
  }, [id, activeTab, isCreate, fetchQuestionTab]);

  const handleCancel = useCallback(() => {
    const isDirty = isInfoDirty() || isOptionsDirty() || isCategoriesDirty() || isCodingDirty();

    if (isDirty) {
      setShowCancelModal(true);
    } else {
      if (onClose) onClose();
      else navigate("/admin/questions");
    }
  }, [onClose, navigate, isInfoDirty, isOptionsDirty, isCategoriesDirty]);

  const handleCancelRef = useRef(handleCancel);

  useEffect(() => {
    handleCancelRef.current = handleCancel;
  }, [handleCancel]);

  useEffect(() => {
    if (registerCloseHandler) {
      registerCloseHandler(() => () => {
        handleCancelRef.current();
      });
    }
    return () => {
      if (registerCloseHandler) {
        registerCloseHandler(null);
      }
    };
  }, [registerCloseHandler]);

  const handleInfoSubmit = (e, mode = "save") => {
    if (e) e.preventDefault();
    const onSaveSuccess = (res) => {
      const msg = res.message || "Question info saved successfully.";
      if (isCreate) {
        const encryptedNewId = encryptValue(String(res.data.question_id));
        if (onIdChange) {
          showFlash("success", msg);
          onSuccess?.("saveAndContinue", msg); // Notify parent grid that data was saved, without closing the layer
          onIdChange(encryptedNewId);
        } else {
          showFlash("success", "Question saved successfully. You may now configure answer choices and scoring rules.");
          navigate(`/admin/questions/edit/${encryptedNewId}`);
        }
      } else {
        if (mode === "saveAndContinue") {
          showFlash("success", msg);
          onSuccess?.("saveAndContinue", msg);
        } else {
          onSuccess?.(mode, msg);
        }
      }
    };
    saveQuestionInfo(e, id, onSaveSuccess);
  };

  const handleCodingSubmit = (e, mode = "save") => {
    if (e) e.preventDefault();

    const configJson = formData.config_json || {};

    if (isSqlType) {
      if (!configJson.schema_sql || !configJson.schema_sql.trim()) {
        showFlash("error", "Database schema definition (DDL) is required for coding evaluation.");
        return;
      }
    }

    // 1. At least one visible & one hidden test case required when status is selectable.
    const selectedStatus = statusOptions.find(s => String(s.value) === String(formData?.status_id));
    if (selectedStatus && selectedStatus.is_selectable === 1) {
      const hasVisible = testCases && testCases.some(tc => Number(tc.is_hidden) === 0);
      const hasHidden = testCases && testCases.some(tc => Number(tc.is_hidden) === 1);
      if (!hasVisible || !hasHidden) {
        showFlash("error", "Please provide at least one visible test case and one hidden evaluation test case.");
        return;
      }
    }

    // 2. Argument list validation (only for non-SQL coding questions)
    if (!isSqlType) {
      const configArguments = configJson.arguments || configJson.parameters || [];
      if (configArguments.length === 0) {
        showFlash("error", "Argument list should be non-empty.");
        return;
      }

      // 3. Argument list count should match with each test case's input count.
      const numArguments = configArguments.length;
      for (let i = 0; i < (testCases || []).length; i++) {
        const tc = testCases[i];
        const inputs = tc.input_data ? tc.input_data.split('\n') : [];
        if (inputs.length !== numArguments) {
          showFlash("error", `Test Case #${i + 1} input count (${inputs.length}) does not match the argument list count (${numArguments}).`);
          return;
        }
      }
    }

    if (formData.answer_text && formData.answer_text.trim() && testCases && testCases.length > 0) {
      const answerLang = configJson.answer_language;
      const isConfigEqual = JSON.stringify(configJson) === JSON.stringify(lastPassedConfig);
      const isTestCasesEqual = areTestCasesEqual(testCases, lastPassedTestCases);
      if (
        formData.answer_text !== lastPassedCode ||
        !isConfigEqual ||
        (isSqlType ? 'sql' : answerLang) !== lastPassedLang ||
        !isTestCasesEqual
      ) {
        alert("The Reference Solution has not passed the 'Run test' since your last edits. Please execute 'Run Test' and ensure it passes before saving.");
        return;
      }
    }

    const onSaveSuccess = (res) => {
      const msg = res.message || "Coding settings saved successfully.";
      if (mode === "saveAndContinue") {
        showFlash("success", msg);
        onSuccess?.("saveAndContinue", msg);
      } else {
        onSuccess?.(mode, msg);
      }
    };
    saveQuestionCoding(e, id, testCases, onSaveSuccess);
  };

  if (!isCreate && loading && typeOptions.length === 0) return <Spinner />;

  return (
    <div className={onClose ? "flex-1 flex flex-col min-h-0" : ""}>
      {submitting && <Spinner fullScreen />}
      {!onClose && <PageHeader title={isCreate ? "Add Question" : "Edit Question"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="question_form" onSubmit={(e) => handleInfoSubmit(e, "save")} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="question"
              viewCode="question_form"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              recordId={id}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onTabChange={setActiveTab}
              disabledTabs={isCreate ? (isCodingType ? ["question_coding"] : (isSqlType ? ["question_sql"] : ["question_options"])) : []}
              isLayer={!!onClose}
              modifyTabs={(tabs) => {
                if (isCodingType) {
                  return tabs.map(tab => {
                    if (tab.tab_code === 'question_options') {
                      return {
                        ...tab,
                        tab_code: 'question_coding',
                        label: 'Coding Configuration',
                        component_name: 'QuestionCodingTab'
                      };
                    }
                    return tab;
                  });
                } else if (isSqlType) {
                  return tabs.map(tab => {
                    if (tab.tab_code === 'question_options') {
                      return {
                        ...tab,
                        tab_code: 'question_sql',
                        label: 'SQL Configuration',
                        component_name: 'QuestionSqlTab'
                      };
                    }
                    return tab;
                  });
                }
                return tabs;
              }}
              dirtyTabs={{
                question_info: isInfoDirty() || isCategoriesDirty(),
                question_options: !isCodingType && !isSqlType && isOptionsDirty(),
                question_coding: isCodingType && isCodingDirty(),
                question_sql: isSqlType && isCodingDirty(),
              }}
              tabProps={{
                question_info: {
                  typeOptions,
                  statusOptions,
                  difficultyOptions,
                  sourceOptions,
                  categoryOptions,
                  tagOptions,
                  isCreate,
                  isLayer: !!onClose,
                  onSave: () => handleInfoSubmit({ preventDefault: () => { } }, "save"),
                  onSaveAndContinue: () => handleInfoSubmit({ preventDefault: () => { } }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel,
                  saveDisabled: !!formErrors.question_code || codeChecking,
                  isCustomCode,
                  handleCustomCodeToggle,
                  codeChecking
                },
                question_options: {
                  typeOptions,
                  questionOptions,
                  setQuestionOptions,
                  saveQuestionOptions: (e, recId, opts, mode = "save") => {
                    const handleSuccess = (res) => {
                      const msg = res.message || "Options saved successfully.";
                      fetchedTabsRef.current["options"] = true;
                      fetchQuestionTab(recId, "options");
                      if (mode === "saveAndContinue") {
                        showFlash("success", msg);
                        onSuccess?.("saveAndContinue", msg);
                      } else {
                        onSuccess?.(mode, msg);
                      }
                    };
                    saveQuestionOptions(e, recId, opts, handleSuccess);
                  },
                  submitting,
                  recordId: id,
                  onCancel: handleCancel,
                  initialOptions,
                  setInitialOptions,
                  isOptionsDirty: isOptionsDirty(),
                  isLayer: !!onClose
                },
                question_coding: {
                  isCreate,
                  isLayer: !!onClose,
                  formData,
                  formErrors,
                  onChange: handleInputChange,
                  testCases,
                  setTestCases,
                  codingLanguageOptions: executionEnvironmentOptions,
                  onSave: () => handleCodingSubmit({ preventDefault: () => { } }, "save"),
                  onSaveAndContinue: () => handleCodingSubmit({ preventDefault: () => { } }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel,
                  saveDisabled: false,
                  onTestPass: (code, config, lang, cases) => {
                    setLastPassedCode(code);
                    setLastPassedConfig(config);
                    setLastPassedLang(lang);
                    setLastPassedTestCases(cases);
                  }
                },
                question_sql: {
                  isCreate,
                  isLayer: !!onClose,
                  formData,
                  formErrors,
                  onChange: handleInputChange,
                  testCases,
                  setTestCases,
                  onSave: () => handleCodingSubmit({ preventDefault: () => { } }, "save"),
                  onSaveAndContinue: () => handleCodingSubmit({ preventDefault: () => { } }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel,
                  saveDisabled: false,
                  onTestPass: (code, config, lang, cases) => {
                    setLastPassedCode(code);
                    setLastPassedConfig(config);
                    setLastPassedLang(lang);
                    setLastPassedTestCases(cases);
                  },
                  saveQuestionCoding,
                  recordId: id
                }
              }}
            />
          </div>

          {!onClose && activeTab === "question_info" && (
            <FormActions
              submitting={submitting}
              onCancel={handleCancel}
              showSaveAndContinue={true}
              saveLabel="Save"
              saveDisabled={!!formErrors.question_code || codeChecking}
              onSave={() => handleInfoSubmit({ preventDefault: () => { } }, "save")}
              onSaveAndContinue={() => handleInfoSubmit({ preventDefault: () => { } }, "saveAndContinue")}
            />
          )}

          {!onClose && (activeTab === "question_coding" || activeTab === "question_sql") && (
            <FormActions
              submitting={submitting}
              onCancel={handleCancel}
              showSaveAndContinue={true}
              saveLabel="Save"
              saveDisabled={false}
              onSave={() => handleCodingSubmit({ preventDefault: () => { } }, "save")}
              onSaveAndContinue={() => handleCodingSubmit({ preventDefault: () => { } }, "saveAndContinue")}
            />
          )}
        </form>
      </div>

      <ConfirmModal
        show={showCancelModal}
        title="Unsaved Changes"
        message="You have unsaved changes. Do you want to discard your changes and exit, or keep on the page to save changes?"
        confirmLabel="Discard & Exit"
        cancelLabel="Keep on Page"
        confirmVariant="danger"
        onConfirm={() => {
          setShowCancelModal(false);
          if (onClose) onClose();
          else navigate("/admin/questions");
        }}
        onCancel={() => setShowCancelModal(false)}
      />
    </div>
  );
}
