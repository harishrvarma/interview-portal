
import { useState, useEffect } from "react";
import { useCandidate } from "@/hooks/backend/candidate/useCandidate";
import { encryptValue } from "@/utils/crypto";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";

const EMPTY_FORM = {
  candidate_id: "",
  first_name: "",
  middle_name: "",
  surname: "",
  email: "",
  mobile_number: "",
  alternate_mobile_number: "",
  is_whatsapp_number: 1,
  gender: "",
  dob: "",
  linkedin_url: "",
  github_url: "",
  portfolio_url: "",
  draft_token: "",
  is_active: 0,

  // Academic
  college_id: "",
  course_id: "",
  branch_id: "",
  graduation_year: "",
  current_semester: "",
  current_backlog_count: "0",
  cgpa_score: "",
  education_board: "",
  ssc_percentage_percentile: "",
  education_track: "",
  diploma_percentage: "",
  hsc_stream: "",
  hsc_percentile: "",
  hsc_percentage: "",
  physics_marks: "",
  chemistry_marks: "",
  maths_marks: "",
  jee_percentile: "",
  appeared_jee: false,
  gujcet_percentile: "",
  appeared_gujcet: false,
  interested_designation_id: "",
  category_id: "",

  // Files
  existing_resume_name: "",
  existing_resume_path: "",
  existing_profile_photo_name: "",
  existing_profile_photo_path: "",
  resume: null,
  profile_photo: null
};

export default function CandidateForm({
  isCreate: propIsCreate,
  id,
  onClose,
  onSuccess,
  onIdChange
}) {
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);
  const col = useCandidate();

  const [activeTabCode, setActiveTabCode] = useState("personal_info");
  const [optionsLoaded, setOptionsLoaded] = useState(false);

  // 1. Load lookups + candidate record if edit mode
  useEffect(() => {
    let active = true;
    async function init() {
      setOptionsLoaded(false);
      await col.fetchCandidateOptions();
      if (!active) return;

      if (isCreate) {
        col.setFormData(EMPTY_FORM);
      } else if (id) {
        await col.fetchCandidate(id);
      }
      setOptionsLoaded(true);
    }
    init();
    return () => {
      active = false;
    };
  }, [id, isCreate]);

  // Sync candidateId encryption updates back to the parent grid if created
  useEffect(() => {
    if (col.candidateId && isCreate) {
      const encryptedId = encryptValue(String(col.candidateId));
      onIdChange?.(encryptedId);
    }
  }, [col.candidateId, isCreate, onIdChange]);

  if (!optionsLoaded) return <Spinner fullScreen />;

  const handleSaveTab = async () => {
    if (activeTabCode === "personal_info") {
      await col.savePersonal((newId) => {
        onSuccess?.("saveAndContinue", "Personal details saved successfully.");
      });
    } else if (activeTabCode === "academic_info") {
      await col.saveAcademic(() => {
        if (col.candidateId) {
          const encrypted = encryptValue(String(col.candidateId));
          col.fetchCandidate(encrypted);
        }
        onSuccess?.("saveAndContinue", "Academic details saved successfully.");
      });
    } else if (activeTabCode === "document_info") {
      await col.saveDocuments(() => {
        // Fetch fresh candidate details to update status to SUBMITTED
        if (col.candidateId) {
          const encrypted = encryptValue(String(col.candidateId));
          col.fetchCandidate(encrypted);
        }
        onSuccess?.("save", "Candidate candidate saved successfully.");
        if (onClose) onClose();
      });
    }
  };

  // Get current save button label
  let saveBtnLabel = "Save Personal Info";
  if (activeTabCode === "academic_info") {
    saveBtnLabel = "Save Academic Details";
  } else if (activeTabCode === "document_info") {
    saveBtnLabel = "Save Documents";
  }

  return (
    <div className="h-full flex flex-col min-h-0 bg-white">
      {col.apiLoading && <Spinner fullScreen />}
      <form onSubmit={(e) => e.preventDefault()} noValidate className="flex-grow flex flex-col min-h-0 overflow-y-auto px-6 py-4">
        <EntityFormTabs
          entityCode="candidate"
          viewCode="candidate_form"
          formData={col.formData}
          formErrors={col.formErrors}
          isCreate={isCreate}
          onChange={col.handleInputChange}
          onTabChange={setActiveTabCode}
          disabledTabs={!col.candidateId ? ["academic_info", "document_info"] : []}
          isLayer={true}
          tabProps={{
            personal_info: {
              copyToClipboard: col.copyToClipboard
            },
            academic_info: {
              colleges: col.options.colleges,
              designations: col.options.designations,
              courses: col.options.courses,
              branches: col.options.branches,
              courseBranchMaps: col.options.courseBranchMaps,
              categories: col.options.categories
            },
            document_info: {
              handleFileChange: col.handleFileChange,
              fileServerRoot: col.fileServerRoot,
              resumePreviewUrl: col.resumePreviewUrl,
              photoPreviewUrl: col.photoPreviewUrl
            }
          }}
        />
      </form>

      <div className="flex-shrink-0 bg-gray-50 border-t border-gray-150 px-6 py-4 flex items-center justify-start">
        <FormActions
          submitting={col.apiLoading}
          onSave={handleSaveTab}
          onCancel={onClose}
          saveLabel="Save"
          showSaveAndContinue={false}
          className="p-0 border-t-0 bg-transparent justify-start"
        />
      </div>
    </div>
  );
}
