
import { useState, useCallback, useRef, useEffect } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi, ApiError } from "@/lib/api";

const BASE_URL = "/candidates";
const LIST_URL = "/candidates/list";

export function useCandidate({ defaultSortBy = 'candidate_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "candidate_form",
    routeName: "candidate",
    defaultSortBy,
    defaultSortDir
  });

  const { showFlash } = useFlash();

  // Custom candidates states
  const [options, setOptions] = useState({
    colleges: [],
    designations: [],
    courses: [],
    branches: [],
    courseBranchMaps: [],
    categories: []
  });
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);

  const [candidateId, setCandidateId] = useState(null);
  const [draftToken, setDraftToken] = useState("");
  const [statusLabel, setStatusLabel] = useState("—");

  // Local object URLs for previewing newly selected files
  const [resumePreviewUrl, setResumePreviewUrl] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);

  const fileServerRoot = import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace("/api", "")
    : "";

  const fetchCandidateOptions = useCallback(async () => {
    try {
      setOptionsLoading(true);
      const res = await callApi(`${BASE_URL}/options`);
      if (res.success && res.data) {
        setOptions(res.data);
      }
    } catch (err) {
      showFlash("error", err.message || "Failed to fetch candidate options.");
    } finally {
      setOptionsLoading(false);
    }
  }, [showFlash]);

  // Auto-select when only one option is available for college, course, or branch
  useEffect(() => {
    if (options.colleges && options.colleges.length === 1 && !core.formData.college_id) {
      core.setFormData(prev => ({ ...prev, college_id: String(options.colleges[0].college_id) }));
    }
  }, [options.colleges, core.formData.college_id, core.setFormData]);

  useEffect(() => {
    if (options.courses && options.courses.length === 1 && !core.formData.course_id) {
      core.setFormData(prev => ({ ...prev, course_id: String(options.courses[0].course_id), branch_id: '' }));
    }
  }, [options.courses, core.formData.course_id, core.setFormData]);

  useEffect(() => {
    if (!core.formData.course_id || !options.branches || !options.courseBranchMaps) return;
    const allowedBranchIds = options.courseBranchMaps
      .filter(m => String(m.course_id) === String(core.formData.course_id))
      .map(m => m.branch_id);
    const filteredBranches = options.branches.filter(b => allowedBranchIds.includes(b.branch_id));
    if (filteredBranches.length === 1 && !core.formData.branch_id) {
      core.setFormData(prev => ({ ...prev, branch_id: String(filteredBranches[0].branch_id) }));
    }
  }, [core.formData.course_id, core.formData.branch_id, options.branches, options.courseBranchMaps, core.setFormData]);

  const fetchCandidate = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`);
      if (res.success && res.data) {
        const d = res.data;
        setCandidateId(d.candidate_id);
        setDraftToken(d.draft_token || "");
        setStatusLabel(d.status_label || "—");

        core.setFormData({
          candidate_id: d.candidate_id,
          first_name: d.first_name || "",
          middle_name: d.middle_name || "",
          surname: d.surname || "",
          email: d.email || "",
          mobile_number: d.mobile_number || "",
          alternate_mobile_number: d.alternate_mobile_number || "",
          is_whatsapp_number: d.is_whatsapp_number != null ? Number(d.is_whatsapp_number) : 1,
          gender: d.gender || "",
          dob: d.dob ? d.dob.substring(0, 10) : "",
          linkedin_url: d.linkedin_url || "",
          github_url: d.github_url || "",
          portfolio_url: d.portfolio_url || "",
          draft_token: d.draft_token || "",
          is_active: d.is_active != null ? Number(d.is_active) : 0,

          // Academic
          college_id: d.college_id || "",
          course_id: d.course_id || "",
          branch_id: d.branch_id || "",
          graduation_year: d.graduation_year || "",
          current_semester: d.current_semester || "",
          current_backlog_count: d.current_backlog_count || "0",
          cgpa_score: d.cgpa_score || "",
          education_board: d.education_board || "",
          ssc_percentage_percentile: d.ssc_percentage_percentile || "",
          education_track: d.education_track || "",
          diploma_percentage: d.diploma_percentage || "",
          hsc_stream: d.hsc_stream || "",
          hsc_percentile: d.hsc_percentile || "",
          hsc_percentage: d.hsc_percentage || "",
          physics_marks: d.physics_marks || "",
          chemistry_marks: d.chemistry_marks || "",
          maths_marks: d.maths_marks || "",
          jee_percentile: d.jee_percentile || "",
          appeared_jee: !!d.appeared_jee,
          gujcet_percentile: d.gujcet_percentile || "",
          appeared_gujcet: !!d.appeared_gujcet,
          interested_designation_id: d.interested_designation_id || "",
          category_id: d.category_id || "",
          category_ids: (d.category_ids && Array.isArray(d.category_ids) && d.category_ids.length > 0)
            ? d.category_ids.map(String)
            : (d.category_id ? [String(d.category_id)] : []),

          // Files Metadata
          existing_resume_name: d.existing_resume_name || "",
          existing_resume_path: d.existing_resume_path || "",
          existing_profile_photo_name: d.existing_profile_photo_name || "",
          existing_profile_photo_path: d.existing_profile_photo_path || "",

          // Keep file inputs empty initially
          resume: null,
          profile_photo: null
        });
      }
    } catch (err) {
      showFlash("error", err.message || "Failed to fetch candidate details.");
    } finally {
      setApiLoading(false);
    }
  }, [core, showFlash]);

  const handleInputChange = useCallback((e, directVal) => {
    let name, value, type, checked;
    if (e && typeof e === 'object' && 'target' in e && e.target) {
      name = e.target.name;
      value = e.target.value;
      type = e.target.type;
      checked = e.target.checked;
    } else if (typeof e === 'string') {
      name = e;
      value = directVal;
      type = undefined;
      checked = undefined;
    } else {
      return;
    }

    const integerFields = [
      'physics_marks',
      'chemistry_marks',
      'maths_marks',
      'current_semester',
      'current_backlog_count',
      'mobile_number',
      'alternate_mobile_number'
    ];

    const decimalFields = [
      'cgpa_score',
      'ssc_percentage_percentile',
      'hsc_percentile',
      'hsc_percentage',
      'diploma_percentage',
      'jee_percentile',
      'gujcet_percentile'
    ];

    let sanitizedValue = type === "checkbox" ? checked : value;
    if (type !== "checkbox" && typeof value === 'string') {
      if (integerFields.includes(name)) {
        sanitizedValue = value.replace(/[^0-9]/g, '');
        if (name === 'mobile_number' || name === 'alternate_mobile_number') {
          sanitizedValue = sanitizedValue.slice(0, 10);
        }
      } else if (decimalFields.includes(name)) {
        sanitizedValue = value.replace(/[^0-9.]/g, '');
        const parts = sanitizedValue.split('.');
        if (parts.length > 2) {
          sanitizedValue = parts[0] + '.' + parts.slice(1).join('');
        }
      }
    }

    core.setFormData((prev) => {
      const updated = { ...prev, [name]: sanitizedValue };

      if (name === 'category_ids') {
        const arr = Array.isArray(sanitizedValue) ? sanitizedValue : (sanitizedValue ? [sanitizedValue] : []);
        updated.category_ids = arr;
        updated.category_id = arr[0] || '';
      } else if (name === 'category_id') {
        const arr = Array.isArray(sanitizedValue) ? sanitizedValue : (sanitizedValue ? [sanitizedValue] : []);
        updated.category_ids = arr;
        updated.category_id = arr[0] || '';
      } else if (name === 'interested_designation_id') {
        const selected = options.designations.find(d => String(d.designation_id) === String(sanitizedValue));
        if (!selected || selected.is_technical !== 1) {
          updated.category_id = '';
          updated.category_ids = [];
        }
      } else if (name === 'course_id') {
        updated.branch_id = '';
      } else if (name === 'education_track') {
        if (sanitizedValue === 'Diploma') {
          updated.education_board = '';
          updated.hsc_stream = '';
          updated.hsc_percentile = '';
          updated.hsc_percentage = '';
          updated.physics_marks = '';
          updated.chemistry_marks = '';
          updated.maths_marks = '';
          updated.appeared_jee = false;
          updated.jee_percentile = '';
          updated.appeared_gujcet = false;
          updated.gujcet_percentile = '';
        } else if (sanitizedValue === 'HSC') {
          updated.diploma_percentage = '';
        }
      } else if (name === 'education_board') {
        if (sanitizedValue === 'GSEB') {
          updated.hsc_percentage = '';
        } else if (sanitizedValue === 'CBSE') {
          updated.hsc_percentile = '';
        }
      } else if (name === 'hsc_stream') {
        if (sanitizedValue !== 'Science') {
          updated.physics_marks = '';
          updated.chemistry_marks = '';
          updated.maths_marks = '';
          updated.appeared_jee = false;
          updated.jee_percentile = '';
          updated.appeared_gujcet = false;
          updated.gujcet_percentile = '';
        }
      } else if (name === 'appeared_jee') {
        if (!sanitizedValue) {
          updated.jee_percentile = '';
        }
      } else if (name === 'appeared_gujcet') {
        if (!sanitizedValue) {
          updated.gujcet_percentile = '';
        }
      }

      return updated;
    });

    if (core.formErrors[name]) {
      core.setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }

    // Clear validation errors for hidden fields
    if (name === 'education_track') {
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        if (sanitizedValue === 'Diploma') {
          delete copy.education_board;
          delete copy.hsc_stream;
          delete copy.hsc_percentile;
          delete copy.hsc_percentage;
          delete copy.physics_marks;
          delete copy.chemistry_marks;
          delete copy.maths_marks;
          delete copy.appeared_jee;
          delete copy.jee_percentile;
          delete copy.appeared_gujcet;
          delete copy.gujcet_percentile;
        } else if (sanitizedValue === 'HSC') {
          delete copy.diploma_percentage;
        }
        return copy;
      });
    } else if (name === 'education_board') {
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        if (sanitizedValue === 'GSEB') {
          delete copy.hsc_percentage;
        } else if (sanitizedValue === 'CBSE') {
          delete copy.hsc_percentile;
        }
        return copy;
      });
    } else if (name === 'hsc_stream' && sanitizedValue !== 'Science') {
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.physics_marks;
        delete copy.chemistry_marks;
        delete copy.maths_marks;
        delete copy.appeared_jee;
        delete copy.jee_percentile;
        delete copy.appeared_gujcet;
        delete copy.gujcet_percentile;
        return copy;
      });
    } else if (name === 'appeared_jee' && !sanitizedValue) {
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.jee_percentile;
        return copy;
      });
    } else if (name === 'appeared_gujcet' && !sanitizedValue) {
      core.setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy.gujcet_percentile;
        return copy;
      });
    }
  }, [core, options.designations]);

  const handleFileChange = useCallback((e) => {
    const { name, files } = e.target;
    if (!files || files.length === 0) return;

    const file = files[0];
    const errors = { ...core.formErrors };

    if (name === "resume") {
      if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
        errors.resume = "Resume must be a PDF file only.";
        core.setFormErrors(errors);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        errors.resume = "Resume size must not exceed 5MB.";
        core.setFormErrors(errors);
        return;
      }
      delete errors.resume;
      core.setFormErrors(errors);
      core.setFormData(prev => ({ ...prev, resume: file }));
      setResumePreviewUrl(URL.createObjectURL(file));
    }

    if (name === "profile_photo") {
      if (!file.type.startsWith("image/")) {
        errors.profile_photo = "Profile photo must be a JPG or PNG image.";
        core.setFormErrors(errors);
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        errors.profile_photo = "Profile photo size must not exceed 2MB.";
        core.setFormErrors(errors);
        return;
      }

      // Check image dimensions (min 200x200)
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        if (img.width < 200 || img.height < 200) {
          errors.profile_photo = `Profile photo dimensions must be at least 200x200 px. Actual: ${img.width}x${img.height} px.`;
          core.setFormErrors({ ...errors });
        } else {
          delete errors.profile_photo;
          core.setFormErrors({ ...errors });
          core.setFormData(prev => ({ ...prev, profile_photo: file }));
          setPhotoPreviewUrl(img.src);
        }
      };
      img.onerror = () => {
        errors.profile_photo = "Invalid image file.";
        core.setFormErrors(errors);
      };
    }
  }, [core]);

  const validatePersonal = useCallback((data) => {
    const errs = {};
    if (!data.first_name?.trim()) errs.first_name = "First name is required.";
    if (!data.surname?.trim()) errs.surname = "Last name is required.";

    if (!data.email?.trim()) {
      errs.email = "Email address is required.";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.email.trim())) {
        errs.email = "Please enter a valid email address.";
      }
    }

    if (!data.mobile_number?.trim()) {
      errs.mobile_number = "Mobile number is required.";
    } else {
      const mobileRegex = /^[0-9]{10}$/;
      if (!mobileRegex.test(data.mobile_number.trim())) {
        errs.mobile_number = "Mobile number must be exactly 10 digits.";
      }
    }

    const isWhatsapp = data.is_whatsapp_number === 1 || data.is_whatsapp_number === '1' || data.is_whatsapp_number === true;
    if (!isWhatsapp) {
      if (!data.alternate_mobile_number?.trim()) {
        errs.alternate_mobile_number = "WhatsApp number is required when alternate WhatsApp is not enabled.";
      } else {
        const mobileRegex = /^[0-9]{10}$/;
        if (!mobileRegex.test(data.alternate_mobile_number.trim())) {
          errs.alternate_mobile_number = "WhatsApp number must be exactly 10 digits.";
        }
      }
    }

    if (!data.dob) {
      errs.dob = "Date of birth is required.";
    } else {
      const selectedDate = new Date(data.dob);
      const limitDate = new Date();
      limitDate.setFullYear(limitDate.getFullYear() - 20);
      limitDate.setHours(0, 0, 0, 0);
      selectedDate.setHours(0, 0, 0, 0);
      if (selectedDate > limitDate) {
        errs.dob = "Candidate must be at least 20 years old.";
      }
    }
    if (!data.gender) {
      errs.gender = "Gender is required.";
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const validateAcademic = useCallback((data) => {
    const errs = {};
    if (options.colleges && options.colleges.length > 0 && !data.college_id) {
      errs.college_id = "College selection is required.";
    }
    if (!data.course_id) errs.course_id = "Course is required.";
    if (!data.branch_id) errs.branch_id = "Branch is required.";
    if (!data.graduation_year) errs.graduation_year = "Graduation year is required.";
    if (!data.current_semester) errs.current_semester = "Current semester is required.";

    if (data.cgpa_score === "" || data.cgpa_score === undefined || data.cgpa_score === null) {
      errs.cgpa_score = "CPI / CGPA score is required.";
    } else {
      const cgpa = Number(data.cgpa_score);
      if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
        errs.cgpa_score = "CPI / CGPA score must be between 0.00 and 10.00.";
      }
    }

    if (data.ssc_percentage_percentile === "" || data.ssc_percentage_percentile === undefined || data.ssc_percentage_percentile === null) {
      errs.ssc_percentage_percentile = "SSC Percentage/Percentile is required.";
    } else {
      const ssc = Number(data.ssc_percentage_percentile);
      if (isNaN(ssc) || ssc < 0 || ssc > 100) {
        errs.ssc_percentage_percentile = "SSC score must be between 0.00 and 100.00.";
      }
    }

    if (!data.education_track) {
      errs.education_track = "Education track selection is required.";
    } else if (data.education_track === "Diploma") {
      if (data.diploma_percentage === "" || data.diploma_percentage === undefined || data.diploma_percentage === null) {
        errs.diploma_percentage = "Diploma percentage is required.";
      } else {
        const dip = Number(data.diploma_percentage);
        if (isNaN(dip) || dip < 0 || dip > 100) {
          errs.diploma_percentage = "Diploma percentage must be between 0.00 and 100.00.";
        }
      }
    } else if (data.education_track === "HSC") {
      if (!data.hsc_stream) errs.hsc_stream = "HSC stream selection is required.";
      if (!data.education_board) errs.education_board = "Education board selection is required.";

      if (data.education_board === "GSEB") {
        if (data.hsc_percentile === "" || data.hsc_percentile === undefined || data.hsc_percentile === null) {
          errs.hsc_percentile = "HSC percentile is required for GSEB.";
        } else {
          const val = Number(data.hsc_percentile);
          if (isNaN(val) || val < 0 || val > 100) {
            errs.hsc_percentile = "HSC percentile must be between 0.00 and 100.00.";
          }
        }
      } else if (data.education_board === "CBSE") {
        if (data.hsc_percentage === "" || data.hsc_percentage === undefined || data.hsc_percentage === null) {
          errs.hsc_percentage = "HSC percentage is required for CBSE.";
        } else {
          const val = Number(data.hsc_percentage);
          if (isNaN(val) || val < 0 || val > 100) {
            errs.hsc_percentage = "HSC percentage must be between 0.00 and 100.00.";
          }
        }
      }

      if (data.hsc_stream === "Science") {
        if (data.physics_marks === "" || data.physics_marks === undefined || data.physics_marks === null) {
          errs.physics_marks = "Physics marks are required.";
        } else {
          const val = Number(data.physics_marks);
          if (isNaN(val) || val < 0 || val > 100) errs.physics_marks = "Marks must be between 0 and 100.";
        }

        if (data.chemistry_marks === "" || data.chemistry_marks === undefined || data.chemistry_marks === null) {
          errs.chemistry_marks = "Chemistry marks are required.";
        } else {
          const val = Number(data.chemistry_marks);
          if (isNaN(val) || val < 0 || val > 100) errs.chemistry_marks = "Marks must be between 0 and 100.";
        }

        if (data.maths_marks === "" || data.maths_marks === undefined || data.maths_marks === null) {
          errs.maths_marks = "Maths marks are required.";
        } else {
          const val = Number(data.maths_marks);
          if (isNaN(val) || val < 0 || val > 100) errs.maths_marks = "Marks must be between 0 and 100.";
        }

        if (data.appeared_jee) {
          if (data.jee_percentile === "" || data.jee_percentile === undefined || data.jee_percentile === null) {
            errs.jee_percentile = "JEE percentile is required.";
          } else {
            const val = Number(data.jee_percentile);
            if (isNaN(val) || val < 0 || val > 100) errs.jee_percentile = "Percentile must be between 0.00 and 100.00.";
          }
        }

        if (data.appeared_gujcet) {
          if (data.gujcet_percentile === "" || data.gujcet_percentile === undefined || data.gujcet_percentile === null) {
            errs.gujcet_percentile = "GujCET percentile is required.";
          } else {
            const val = Number(data.gujcet_percentile);
            if (isNaN(val) || val < 0 || val > 120) errs.gujcet_percentile = "Percentile must be between 0.00 and 120.00.";
          }
        }
      }
    }

    if (!data.interested_designation_id) {
      errs.interested_designation_id = "Interested designation is required.";
    } else {
      const selected = options.designations.find(d => String(d.designation_id) === String(data.interested_designation_id));
      const hasCat = (Array.isArray(data.category_ids) && data.category_ids.length > 0) || !!data.category_id;
      if (selected && selected.is_technical === 1 && !hasCat) {
        errs.category_id = "Technology selection is required for technical designation.";
      }
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core, options]);

  const validateDocuments = useCallback((data) => {
    const errs = {};
    if (!data.candidate_id) {
      errs.resume = "Please save Personal Info first.";
      core.setFormErrors(errs);
      return false;
    }

    // URLs validations
    const urlRegex = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6}(\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=]*)?$/;
    if (data.linkedin_url?.trim() && !urlRegex.test(data.linkedin_url.trim())) {
      errs.linkedin_url = "Invalid LinkedIn profile URL.";
    }
    if (data.github_url?.trim() && !urlRegex.test(data.github_url.trim())) {
      errs.github_url = "Invalid GitHub profile URL.";
    }
    if (data.portfolio_url?.trim() && !urlRegex.test(data.portfolio_url.trim())) {
      errs.portfolio_url = "Invalid Portfolio website URL.";
    }

    // File validations
    if (!data.resume && !data.existing_resume_path) {
      errs.resume = "Resume PDF file upload is required.";
    }
    if (!data.profile_photo && !data.existing_profile_photo_path) {
      errs.profile_photo = "Profile photo upload is required.";
    }

    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const savePersonal = useCallback(async (onSaved) => {
    const formData = core.formData;
    if (!validatePersonal(formData)) {
      showFlash("error", "Please fix validation errors in Personal Info tab.");
      return;
    }

    try {
      setApiLoading(true);
      core.setFormErrors({});

      const body = {
        candidate_id: formData.candidate_id || null,
        first_name: formData.first_name.trim(),
        middle_name: formData.middle_name ? formData.middle_name.trim() : "",
        surname: formData.surname.trim(),
        email: formData.email.trim(),
        mobile_number: formData.mobile_number.trim(),
        is_whatsapp_number: formData.is_whatsapp_number === 1 || formData.is_whatsapp_number === true ? 1 : 0,
        alternate_mobile_number: formData.alternate_mobile_number ? formData.alternate_mobile_number.trim() : null,
        dob: formData.dob,
        gender: formData.gender,
        is_active: formData.is_active !== undefined && formData.is_active !== null ? Number(formData.is_active) : 0
      };

      const res = await callApi(`${BASE_URL}/personal`, { method: "POST", body });
      if (res.success && res.data) {
        showFlash("success", "Personal Info saved successfully.");
        setCandidateId(res.data.candidate_id);
        setDraftToken(res.data.draft_token);

        core.setFormData(prev => ({
          ...prev,
          candidate_id: res.data.candidate_id,
          draft_token: res.data.draft_token
        }));

        onSaved?.(res.data.candidate_id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Failed to save Personal Info. Fix errors.");
      } else {
        showFlash("error", err.message || "An error occurred.");
      }
    } finally {
      setApiLoading(false);
    }
  }, [core, validatePersonal, showFlash]);

  const saveAcademic = useCallback(async (onSaved) => {
    const formData = core.formData;
    const combinedData = { ...formData, candidate_id: candidateId || formData.candidate_id };
    if (!validateAcademic(combinedData)) {
      showFlash("error", "Please fix validation errors in Academic tab.");
      return;
    }

    try {
      setApiLoading(true);
      core.setFormErrors({});

      const activeCatIds = (Array.isArray(combinedData.category_ids) && combinedData.category_ids.length > 0)
        ? combinedData.category_ids
        : (combinedData.category_id ? [combinedData.category_id] : []);

      const body = {
        candidate_id: combinedData.candidate_id,
        college_id: combinedData.college_id ? parseInt(combinedData.college_id) : null,
        course_id: combinedData.course_id ? parseInt(combinedData.course_id) : null,
        branch_id: combinedData.branch_id ? parseInt(combinedData.branch_id) : null,
        graduation_year: combinedData.graduation_year ? parseInt(combinedData.graduation_year) : null,
        current_semester: combinedData.current_semester ? parseInt(combinedData.current_semester) : null,
        current_backlog_count: combinedData.current_backlog_count !== "" ? parseInt(combinedData.current_backlog_count) : 0,
        cgpa_score: combinedData.cgpa_score ? parseFloat(combinedData.cgpa_score) : null,
        education_board: combinedData.education_board || null,
        ssc_percentage_percentile: combinedData.ssc_percentage_percentile ? parseFloat(combinedData.ssc_percentage_percentile) : null,
        education_track: combinedData.education_track,
        diploma_percentage: combinedData.education_track === "Diploma" && combinedData.diploma_percentage ? parseFloat(combinedData.diploma_percentage) : null,
        hsc_stream: combinedData.education_track === "HSC" ? combinedData.hsc_stream : null,
        hsc_percentile: combinedData.education_track === "HSC" && combinedData.education_board === "GSEB" && combinedData.hsc_percentile ? parseFloat(combinedData.hsc_percentile) : null,
        hsc_percentage: combinedData.education_track === "HSC" && combinedData.education_board === "CBSE" && combinedData.hsc_percentage ? parseFloat(combinedData.hsc_percentage) : null,
        physics_marks: combinedData.education_track === "HSC" && combinedData.hsc_stream === "Science" && combinedData.physics_marks !== "" ? parseInt(combinedData.physics_marks) : null,
        chemistry_marks: combinedData.education_track === "HSC" && combinedData.hsc_stream === "Science" && combinedData.chemistry_marks !== "" ? parseInt(combinedData.chemistry_marks) : null,
        maths_marks: combinedData.education_track === "HSC" && combinedData.hsc_stream === "Science" && combinedData.maths_marks !== "" ? parseInt(combinedData.maths_marks) : null,
        jee_percentile: combinedData.education_track === "HSC" && combinedData.hsc_stream === "Science" && combinedData.appeared_jee && combinedData.jee_percentile ? parseFloat(combinedData.jee_percentile) : null,
        gujcet_percentile: combinedData.education_track === "HSC" && combinedData.hsc_stream === "Science" && combinedData.appeared_gujcet && combinedData.gujcet_percentile ? parseFloat(combinedData.gujcet_percentile) : null,
        interested_designation_id: combinedData.interested_designation_id ? parseInt(combinedData.interested_designation_id) : null,
        category_id: activeCatIds[0] ? parseInt(activeCatIds[0]) : null,
        category_ids: activeCatIds
      };

      const res = await callApi(`${BASE_URL}/academic`, { method: "POST", body });
      if (res.success) {
        showFlash("success", "Academic details saved successfully.");
        onSaved?.();
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Failed to save Academic details. Fix errors.");
      } else {
        showFlash("error", err.message || "An error occurred.");
      }
    } finally {
      setApiLoading(false);
    }
  }, [core, candidateId, validateAcademic, showFlash]);

  const saveDocuments = useCallback(async (onSaved) => {
    const formData = core.formData;
    const combinedData = { ...formData, candidate_id: candidateId || formData.candidate_id };
    if (!validateDocuments(combinedData)) {
      showFlash("error", "Please fix validation errors in Documents tab.");
      return;
    }

    try {
      setApiLoading(true);
      core.setFormErrors({});

      // Build Multipart Form Data
      const payload = new FormData();
      payload.append("candidate_id", combinedData.candidate_id);
      payload.append("linkedin_url", combinedData.linkedin_url ? combinedData.linkedin_url.trim() : "");
      payload.append("github_url", combinedData.github_url ? combinedData.github_url.trim() : "");
      payload.append("portfolio_url", combinedData.portfolio_url ? combinedData.portfolio_url.trim() : "");

      if (combinedData.resume) {
        payload.append("resume", combinedData.resume);
      }
      if (combinedData.profile_photo) {
        payload.append("profile_photo", combinedData.profile_photo);
      }

      // API call with FormData
      const res = await callApi(`${BASE_URL}/documents`, {
        method: "POST",
        body: payload
      });

      if (res.success) {
        showFlash("success", "Documents saved successfully.");
        onSaved?.();
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        core.setFormErrors(err.errors);
        showFlash("error", "Failed to save Documents. Fix errors.");
      } else {
        showFlash("error", err.message || "An error occurred.");
      }
    } finally {
      setApiLoading(false);
    }
  }, [core, candidateId, validateDocuments, showFlash]);

  // Copy to clipboard helper
  const copyToClipboard = useCallback(async (text) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showFlash("success", "Copied to clipboard!");
        return true;
      } else {
        // Fallback for non-secure HTTP contexts
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";  // Avoid scrolling to bottom
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const success = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (success) {
          showFlash("success", "Copied to clipboard!");
          return true;
        } else {
          throw new Error("execCommand copy failed");
        }
      }
    } catch (err) {
      showFlash("error", "Failed to copy text.");
      return false;
    }
  }, [showFlash]);

  return {
    ...core,
    handleInputChange,
    options,
    optionsLoading,
    apiLoading,
    candidateId,
    draftToken,
    statusLabel,
    fileServerRoot,
    resumePreviewUrl,
    photoPreviewUrl,
    fetchCandidateOptions,
    fetchCandidate,
    handleFileChange,
    savePersonal,
    saveAcademic,
    saveDocuments,
    copyToClipboard
  };
}
