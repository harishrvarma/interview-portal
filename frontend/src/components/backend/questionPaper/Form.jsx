import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuestionPaper } from "@/hooks/backend/questionPaper/useQuestionPaper";
import { useFlash } from "@/context/FlashContext";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { encryptValue } from "@/utils/crypto";

export default function QuestionPaperForm({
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

  const [activeTab, setActiveTab] = useState("paper_info");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [loadedTabs, setLoadedTabs] = useState([]);

  const {
    formData, formErrors, submitting, loading,
    designationOptions, statusOptions, policyOptions, difficultyOptions,
    paperSections, setPaperSections, setFormData,
    handleInputChange,
    fetchFormOptions, fetchPaperTab,
    savePaperInfo, savePaperQuestions,
    isInfoDirty, isQuestionsDirty,
    preventQuestionUpdates,
    policyCompliance, showComplianceModal, setShowComplianceModal,
    checkingPolicy, checkPolicyCompliance
  } = useQuestionPaper({ isCreate });

  useEffect(() => {
    setLoadedTabs([]);
  }, [id]);

  useEffect(() => {
    fetchFormOptions();
  }, [fetchFormOptions]);

  useEffect(() => {
    if (!isCreate && id) {
      let tabName = "info";
      if (activeTab === "paper_questions") tabName = "questions";
      if (!loadedTabs.includes(tabName)) {
        fetchPaperTab(id, tabName).then(() => {
          setLoadedTabs(prev => [...prev, tabName]);
        });
      }
    }
  }, [id, activeTab, isCreate, fetchPaperTab, loadedTabs]);

  const handleCancel = useCallback(() => {
    const isDirty = isInfoDirty() || isQuestionsDirty();

    if (isDirty) {
      setShowCancelModal(true);
    } else {
      if (onClose) onClose();
      else navigate("/admin/papers");
    }
  }, [onClose, navigate, isInfoDirty, isQuestionsDirty]);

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
      const msg = res.message || "Question paper info saved successfully.";
      if (isCreate) {
        const encryptedNewId = encryptValue(String(res.data.paper_id));
        if (onIdChange) {
          showFlash("success", msg);
          onSuccess?.("saveAndContinue", msg);
          onIdChange(encryptedNewId);
          if (mode === "saveAndContinue") {
            setActiveTab("paper_questions");
          }
        } else {
          showFlash("success", "Question paper created successfully. You may now add sections and map questions.");
          navigate(`/admin/papers/edit/${encryptedNewId}`);
        }
      } else {
        onSuccess?.(mode, msg);
        if (mode === "saveAndContinue") {
          setActiveTab("paper_questions");
        }
      }
    };
    savePaperInfo(e, id, onSaveSuccess);
  };

  const handleQuestionsSubmit = (e, mode = "save") => {
    if (e) e.preventDefault();
    const onSaveSuccess = (res) => {
      onSuccess?.(mode, res.message || "Sections and questions saved successfully.");
      if (mode === "save") {
        if (onClose) onClose();
        else navigate("/admin/papers");
      } else if (mode === "saveAndContinue") {
        // Stay on page and fetch fresh data to sync initialSections and info state
        fetchPaperTab(id, "questions").then(() => {
          fetchPaperTab(id, "info");
        });
      }
    };
    savePaperQuestions(e, id, paperSections, onSaveSuccess);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "flex-1 flex flex-col min-h-0" : ""}>
      {submitting && <Spinner fullScreen />}
      {!onClose && <PageHeader title={isCreate ? "Add Paper" : "Edit Paper"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="question_paper_form" onSubmit={(e) => handleInfoSubmit(e, "save")} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="question_paper"
              viewCode="question_paper_form"
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              recordId={id}
              onTabChange={setActiveTab}
              disabledTabs={isCreate ? ["paper_questions"] : []}
              isLayer={!!onClose}
              dirtyTabs={{
                paper_info: isInfoDirty(),
                paper_questions: isQuestionsDirty()
              }}
              tabProps={{
                 paper_info: {
                   designationOptions,
                   statusOptions,
                   policyOptions,
                   difficultyOptions,
                   isCreate,
                   isLayer: !!onClose,
                   policyCompliance,
                   showComplianceModal,
                   setShowComplianceModal,
                   checkingPolicy,
                   checkPolicyCompliance,
                   setFormData,
                  onSave: () => handleInfoSubmit({ preventDefault: () => {} }, "save"),
                  onSaveAndContinue: () => handleInfoSubmit({ preventDefault: () => {} }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel
                },
                paper_questions: {
                  paperSections,
                  setPaperSections,
                  isCreate,
                  isLayer: !!onClose,
                  onSave: () => handleQuestionsSubmit({ preventDefault: () => {} }, "save"),
                  onSaveAndContinue: () => handleQuestionsSubmit({ preventDefault: () => {} }, "saveAndContinue"),
                  submitting,
                  onCancel: handleCancel,
                  recordId: id,
                  formData,
                  preventQuestionUpdates
                }
              }}
            />
          </div>

          {!onClose && activeTab === "paper_info" && (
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

          {!onClose && activeTab === "paper_questions" && (
            <FormActions
              submitting={submitting}
              onCancel={handleCancel}
              showSaveAndContinue={!preventQuestionUpdates}
              saveLabel="Save"
              saveDisabled={preventQuestionUpdates}
              onSave={() => handleQuestionsSubmit({ preventDefault: () => {} }, "save")}
              onSaveAndContinue={() => handleQuestionsSubmit({ preventDefault: () => {} }, "saveAndContinue")}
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
          else navigate("/admin/papers");
        }}
        onCancel={() => setShowCancelModal(false)}
      />
    </div>
  );
}
