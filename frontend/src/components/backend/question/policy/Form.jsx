import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuestionPolicy } from "@/hooks/backend/question/policy/useQuestionPolicy";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { encryptValue } from "@/utils/crypto";

export default function QuestionPolicyForm({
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

  const [activeTab, setActiveTab] = useState("question_policy_info");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [loadedTabs, setLoadedTabs] = useState([]);

  const {
    formData, formErrors, submitting, loading,
    difficultyOptions, categoryOptions, typeOptions, designationOptions, statusOptions,
    policySections, setPolicySections,
    handleInputChange,
    fetchFormOptions, fetchPolicyTab,
    savePolicyInfo, savePolicyRule,
    isInfoDirty
  } = useQuestionPolicy({ isCreate });

  useEffect(() => {
    setLoadedTabs([]);
  }, [id]);

  useEffect(() => {
    fetchFormOptions();
  }, [fetchFormOptions]);

  useEffect(() => {
    if (!isCreate && id) {
      let tabName = "info";
      if (activeTab === "question_policy_rule") tabName = "rule";
      if (!loadedTabs.includes(tabName)) {
        fetchPolicyTab(id, tabName).then(() => {
          setLoadedTabs(prev => [...prev, tabName]);
        });
      }
    }
  }, [id, activeTab, isCreate, fetchPolicyTab, loadedTabs]);

  const handleCancel = useCallback(() => {
    const isDirty = isInfoDirty();

    if (isDirty) {
      setShowCancelModal(true);
    } else {
      if (onClose) onClose();
      else navigate("/admin/question-policies");
    }
  }, [onClose, navigate, isInfoDirty]);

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
    if (e && e.preventDefault) e.preventDefault();
    const onSaveSuccess = (res) => {
      const msg = res.message || "Question policy saved successfully.";
      if (isCreate) {
        const encryptedNewId = encryptValue(String(res.data.policy_id));
        if (onIdChange) {
          showFlash("success", msg);
          onSuccess?.("saveAndContinue", msg);
          onIdChange(encryptedNewId);
          setActiveTab("question_policy_info");
        } else {
          onSuccess?.(mode, msg);
          if (mode === "save") {
            if (onClose) onClose();
            else navigate("/admin/question-policies");
          } else if (mode === "saveAndContinue") {
            navigate(`/admin/question-policies/edit/${encryptedNewId}`);
          }
        }
      } else {
        onSuccess?.(mode, msg);
        if (mode === "save") {
          if (onClose) onClose();
          else navigate("/admin/question-policies");
        }
      }
    };
    savePolicyInfo(e, id, onSaveSuccess);
  };

  const handleRuleSubmit = (e, mode = "save", overrideSections = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const onSaveSuccess = (res) => {
      const msg = res.message || "Question policy rules saved successfully.";
      onSuccess?.(mode, msg);
      if (mode === "save") {
        if (onClose) onClose();
        else navigate("/admin/question-policies");
      }
    };
    savePolicyRule(overrideSections || policySections, id, onSaveSuccess);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "flex-1 flex flex-col min-h-0" : ""}>
      {submitting && <Spinner fullScreen />}
      {!onClose && <PageHeader title={isCreate ? "Add Policy" : "Edit Policy"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="question_policy_form" onSubmit={(e) => {
          if (activeTab === "question_policy_info") handleInfoSubmit(e, "save");
          else if (activeTab === "question_policy_rule") handleRuleSubmit(e, "save");
        }} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="question_policy"
              viewCode="question_policy_form"
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              recordId={id}
              onTabChange={setActiveTab}
              disabledTabs={isCreate ? ["question_policy_rule"] : []}
              isLayer={!!onClose}
              dirtyTabs={{
                question_policy_info: isInfoDirty()
              }}
              tabProps={{
                question_policy_info: {
                  difficultyOptions,
                  designationOptions,
                  statusOptions,
                  isCreate,
                  isLayer: !!onClose,
                  onSave: () => handleInfoSubmit({ preventDefault: () => {} }, "save"),
                  onSaveAndContinue: () => handleInfoSubmit({ preventDefault: () => {} }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel
                },
                question_policy_rule: {
                  policySections,
                  setPolicySections,
                  categoryOptions,
                  typeOptions,
                  difficultyOptions,
                  isCreate,
                  isLayer: !!onClose,
                  onSave: (overrideSecs) => handleRuleSubmit({ preventDefault: () => {} }, "save", overrideSecs),
                  onSaveAndContinue: (overrideSecs) => handleRuleSubmit({ preventDefault: () => {} }, "saveAndContinue", overrideSecs),
                  submitting,
                  onCancel: handleCancel
                }
              }}
            />
          </div>

          {!onClose && activeTab === "question_policy_info" && (
            <FormActions
              submitting={submitting}
              onCancel={handleCancel}
              showSaveAndContinue={true}
              saveLabel="Save"
              saveDisabled={false}
              onSave={() => handleInfoSubmit({ preventDefault: () => {} }, "save")}
              onSaveAndContinue={() => handleInfoSubmit({ preventDefault: () => {} }, "saveAndContinue")}
            />
          )}

          {!onClose && activeTab === "question_policy_rule" && (
            <FormActions
              submitting={submitting}
              onCancel={handleCancel}
              showSaveAndContinue={true}
              saveLabel="Save"
              saveDisabled={false}
              onSave={() => handleRuleSubmit({ preventDefault: () => {} }, "save")}
              onSaveAndContinue={() => handleRuleSubmit({ preventDefault: () => {} }, "saveAndContinue")}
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
          else navigate("/admin/question-policies");
        }}
        onCancel={() => setShowCancelModal(false)}
      />
    </div>
  );
}
