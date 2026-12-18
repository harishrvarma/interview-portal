import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAssessment } from "@/hooks/backend/assessment.js";
import { useFlash } from "@/context/FlashContext";
import { callApi, ApiError } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";

const EMPTY_FORM = {
  assessment_code: "",
  title: "",
  description: "",
  assessment_type_id: "",
  registration_required: "1",
  assessment_status_id: "1",
  registration_url_key: "",
  registration_start_at: "",
  registration_end_at: "",
  category_ids: [],
  designation_ids: [],
  college_ids: [],
  course_ids: [],
  branch_ids: [],
  papers: [],
};

function generateDefaultAssessmentCode() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `DRV${year}${month}${day}${hours}${minutes}${seconds}${rand}`;
}

export default function AssessmentForm({
  isCreate: propIsCreate,
  id: propId,
  duplicateFromId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { showFlash } = useFlash();

  const id = propId !== undefined ? propId : routeId;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);

  const saveModeRef = useRef("save");
  const asm = useAssessment();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [optionsReady, setOptionsReady] = useState(false);

  // ── Initial load: fetch options + (edit) info tab data ───
  useEffect(() => {
    let active = true;
    async function init() {
      setOptionsReady(false);
      setMappingLoaded(false);
      setActiveTabCode(null);

      const data = await asm.fetchFormOptions();
      if (!active) return;

      if (isCreate) {
        if (duplicateFromId) {
          const infoDetails = await asm.fetchTabDetails(duplicateFromId, "info");
          if (!active) return;
          if (infoDetails) {
            const { assessment, category_ids, designation_ids, college_ids = [], course_ids = [], branch_ids = [] } = infoDetails;
            if (college_ids.length > 0) {
              await asm.fetchCoursesForColleges(college_ids);
              if (course_ids.length > 0) {
                await asm.fetchBranchesForCollegesAndCourses(college_ids, course_ids);
              }
            }

            const defaultStatusOpt = data?.statusOptions?.find(opt => opt.is_default);
            const defaultStatusId = defaultStatusOpt ? String(defaultStatusOpt.value) : "1";

            // Generate registration_url_key
            let newUrlKey = "";
            try {
              const res = await callApi("/assessments/generate-url-key");
              if (res.success && res.data) {
                newUrlKey = res.data.url_key;
              }
            } catch (err) {
              console.error("Failed to generate url key", err);
            }

            setFormData({
              assessment_code: generateDefaultAssessmentCode(),
              title: assessment.title ? `${assessment.title} - Copy` : "",
              description: assessment.description || "",
              assessment_type_id: assessment.assessment_type_id != null ? String(assessment.assessment_type_id) : "",
              registration_required: "1",
              assessment_status_id: defaultStatusId,
              registration_url_key: newUrlKey,
              registration_start_at: "", // reset registration dates
              registration_end_at: "",
              category_ids: category_ids || [],
              designation_ids: designation_ids || [],
              college_ids: college_ids,
              course_ids: course_ids,
              branch_ids: branch_ids,
              papers: [],
            });
            asm.filterStatusOptions(defaultStatusId, data?.statusOptions);
          }
        } else {
          const defaultStatusOpt = data?.statusOptions?.find(opt => opt.is_default);
          const defaultStatusId = defaultStatusOpt ? String(defaultStatusOpt.value) : "1";

          setFormData({
            ...EMPTY_FORM,
            assessment_code: generateDefaultAssessmentCode(),
            assessment_status_id: defaultStatusId
          });
          const campusOpt = data?.typeOptions?.find(opt => opt.type_code === 'CAMPUS');
          if (campusOpt) {
            setFormData((prev) => ({
              ...prev,
              assessment_type_id: String(campusOpt.value),
            }));
          }
          asm.filterStatusOptions(defaultStatusId, data?.statusOptions);
        }
      } else if (id) {
        const infoDetails = await asm.fetchTabDetails(id, "info");
        if (!active) return;
        if (infoDetails) {
          const { assessment, category_ids, designation_ids, college_ids = [], course_ids = [], branch_ids = [] } = infoDetails;
          if (college_ids.length > 0) {
            await asm.fetchCoursesForColleges(college_ids);
            if (course_ids.length > 0) {
              await asm.fetchBranchesForCollegesAndCourses(college_ids, course_ids);
            }
          }
          setFormData({
            assessment_code: assessment.assessment_code || "",
            title: assessment.title || "",
            description: assessment.description || "",
            assessment_type_id: assessment.assessment_type_id != null ? String(assessment.assessment_type_id) : "",
            registration_required: assessment.registration_required != null ? String(assessment.registration_required) : "1",
            assessment_status_id: assessment.assessment_status_id != null ? String(assessment.assessment_status_id) : "1",
            registration_url_key: assessment.registration_url_key || "",
            registration_start_at: asm.formatDatetimeLocal(assessment.registration_start_at),
            registration_end_at: asm.formatDatetimeLocal(assessment.registration_end_at),
            category_ids: category_ids || [],
            designation_ids: designation_ids || [],
            college_ids: college_ids,
            course_ids: course_ids,
            branch_ids: branch_ids,
            papers: [],
          });
          if (assessment.assessment_status_id != null) {
            asm.filterStatusOptions(assessment.assessment_status_id, data?.statusOptions);
          }
        }
      }
      setOptionsReady(true);
    }
    init();
    return () => {
      active = false;
    };
  }, [id, isCreate, duplicateFromId]);


  const [activeTabCode, setActiveTabCode] = useState(null);
  const [mappingLoaded, setMappingLoaded] = useState(false);


  // ── Called by EntityFormTabs on each tab activation ─────
  const handleTabChange = (tabCode) => {
    setActiveTabCode(tabCode);
  };


  // ── Field change handler (standard inputs) ───────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'designation_ids') {
        const hasTechnical = (value || []).some((selId) =>
          asm.designationOptions.find((d) => String(d.value) === String(selId))?.is_technical === 1
        );
        if (!hasTechnical) updated.category_ids = [];
      }
      return updated;
    });
    if (asm.formErrors[name]) {
      asm.setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // ── Mapping tab: cascading handlers ─────────────────────
  const handleCollegeChange = async (e) => {
    const val = e.target.value;
    const ids = val ? [Number(val)] : [];
    setFormData((prev) => ({ ...prev, college_ids: ids, course_ids: [], branch_ids: [] }));
    asm.setFormErrors((prev) => ({
      ...prev,
      college_ids: "",
      college_id: "",
      course_ids: "",
      branch_ids: ""
    }));
    asm.setBranchOptions([]);
    if (ids.length > 0) await asm.fetchCoursesForColleges(ids);
    else asm.setCourseOptions([]);
  };

  const handleCourseChange = async (name, newCourses) => {
    const ids = newCourses.map(Number);
    setFormData((prev) => ({ ...prev, course_ids: ids, branch_ids: [] }));
    asm.setFormErrors((prev) => ({ ...prev, course_ids: "", branch_ids: "" }));
    if (formData.college_ids.length > 0 && ids.length > 0)
      await asm.fetchBranchesForCollegesAndCourses(formData.college_ids, ids);
    else asm.setBranchOptions([]);
  };

  const handleBranchChange = (name, newBranches) => {
    setFormData((prev) => ({ ...prev, branch_ids: newBranches.map(Number) }));
    asm.setFormErrors((prev) => ({ ...prev, branch_ids: "" }));
  };

  // ── Tab-wise Save Action Handlers ──────────────────────────
  const handleInfoSave = async (saveMode) => {
    if (!asm.validateTab("info", formData, isCreate, mappingLoaded)) return;

    const payload = { ...formData };
    payload.registration_required = 1;
    payload.assessment_type_id = payload.assessment_type_id ? parseInt(payload.assessment_type_id) : null;

    if (payload.registration_start_at === 'Invalid date' || payload.registration_start_at === '') {
      payload.registration_start_at = null;
    }
    if (payload.registration_end_at === 'Invalid date' || payload.registration_end_at === '') {
      payload.registration_end_at = null;
    }

    try {
      asm.setFormErrors({});
      if (isCreate) {
        await asm.saveAssessment(payload, (data) => {
          const encryptedId = encryptValue(String(data.assessment_id));
          onSuccess?.(saveMode, "Drive created successfully.");
          if (saveMode === "save") {
            if (onClose) onClose();
            else navigate("/admin/assessments");
          } else {
            // Save & Continue clicked
            if (onIdChange) {
              onIdChange(encryptedId);
            } else {
              navigate(`/admin/assessments/edit/${encryptedId}`);
            }
          }
        });
      } else {
        const infoPayload = {
          assessment_code: payload.assessment_code,
          title: payload.title,
          description: payload.description,
          assessment_type_id: payload.assessment_type_id,
          registration_required: payload.registration_required,
          assessment_status_id: payload.assessment_status_id,
          registration_url_key: payload.registration_url_key,
          registration_start_at: payload.registration_start_at,
          registration_end_at: payload.registration_end_at,
          category_ids: payload.category_ids,
          designation_ids: payload.designation_ids,
          college_ids: payload.college_ids,
          course_ids: payload.course_ids,
          branch_ids: payload.branch_ids,
        };
        await asm.updateAssessmentTab(id, "info", infoPayload, (res) => {
          onSuccess?.(saveMode, res?.message || "Drive details saved successfully.");
          if (saveMode === "save") {
            if (onClose) onClose();
            else navigate("/admin/assessments");
          }
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        asm.setFormErrors(err.errors);
        showFlash("error", "Please review and correct the highlighted fields before saving.");
      } else {
        showFlash("error", err.message || "Unable to process your request due to a system error. Please try again.");
      }
    }
  };



  if (!optionsReady) return <Spinner fullScreen />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      {!onClose && <PageHeader title={isCreate ? "Add Drive" : "Edit Drive"} />}

      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        {asm.apiLoading && <Spinner fullScreen />}

        <form id="assessment_form" onSubmit={(e) => e.preventDefault()} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-1 flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="assessment"
              viewCode="assessment_form"
              formData={formData}
              formErrors={asm.formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              onTabChange={handleTabChange}
              isLayer={!!onClose}
              tabProps={{
                assessment_info: {
                  isLayer: !!onClose,
                  templateOptions: asm.templateOptions,
                  typeOptions: asm.typeOptions,
                  registrationOptions: asm.registrationOptions,
                  statusOptions: asm.statusOptions,
                  categoryOptions: asm.categoryOptions,
                  designationOptions: asm.designationOptions,
                  collegeOptions: asm.collegeOptions,
                  courseOptions: asm.courseOptions,
                  branchOptions: asm.branchOptions,
                  onCollegeChange: handleCollegeChange,
                  onCourseChange: handleCourseChange,
                  onBranchChange: handleBranchChange,
                  onGenerateUrlKey: async () => {
                    const key = await asm.generateUrlKey();
                    if (key) setFormData(prev => ({ ...prev, registration_url_key: key }));
                  },
                  onCopyUrl: (urlKey) => {
                    const fullUrl = `${import.meta.env.VITE_FRONTEND_URL}/drive/reg/${urlKey}`;
                    return asm.copyToClipboard(fullUrl);
                  },
                  onSave: () => handleInfoSave("save"),
                  onSaveAndContinue: () => handleInfoSave("saveAndContinue"),
                  submitting: asm.apiLoading,
                  onCancel: () => {
                    if (onClose) onClose();
                    else navigate("/admin/assessments");
                  },
                },
              }}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
