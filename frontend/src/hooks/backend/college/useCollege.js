import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/colleges";
const LIST_URL = "/colleges/list";

export function useCollege({ defaultSortBy = 'college_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "college_form",
    routeName: "college",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Active" },
    { value: "0", label: "Inactive" },
  ]);
  const [boolOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);
  const [universityOptions, setUniversityOptions] = useState([]);
  const [districtOptions,   setDistrictOptions]   = useState([]);
  const [collegeTypeOptions, setCollegeTypeOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
      name:               "",
      college_type_id:    "",
      university_id:      "",
      district_id:        "",
      tuition_fee_details: "",
      has_boys_hostel:    "0",
      has_girls_hostel:   "0",
      has_mess:           "0",
      has_transportation: "0",
      remarks:            "",
      is_active:          "1",
    });
    try {
      const [univRes, distRes, typeRes] = await Promise.all([
        callApi("/universities/options"),
        callApi("/districts/options"),
        callApi("/college-types/options"),
      ]);
      setUniversityOptions(univRes.data || []);
      setDistrictOptions(distRes.data   || []);
      setCollegeTypeOptions(typeRes.data || []);
    } catch (err) {
      showFlash("error", "Failed to load form options.");
    }
  }, [core, showFlash]);

  const fetchCollege = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const [res, univRes, distRes, typeRes] = await Promise.all([
        callApi(`${BASE_URL}/${encryptedId}`),
        callApi("/universities/options"),
        callApi("/districts/options"),
        callApi("/college-types/options"),
      ]);
      const college = res.data;
      setUniversityOptions(univRes.data  || []);
      setDistrictOptions(distRes.data    || []);
      setCollegeTypeOptions(typeRes.data || []);
      core.setFormData({
        name:               college.name || "",
        college_type_id:    college.college_type_id != null ? String(college.college_type_id) : "",
        university_id:      college.university_id   != null ? String(college.university_id)   : "",
        district_id:        college.district_id     != null ? String(college.district_id)     : "",
        tuition_fee_details: college.tuition_fee_details || "",
        has_boys_hostel:    college.has_boys_hostel    != null ? String(college.has_boys_hostel)    : "0",
        has_girls_hostel:   college.has_girls_hostel   != null ? String(college.has_girls_hostel)   : "0",
        has_mess:           college.has_mess            != null ? String(college.has_mess)            : "0",
        has_transportation: college.has_transportation  != null ? String(college.has_transportation) : "0",
        remarks:            college.remarks || "",
        is_active:          college.is_active != null ? String(college.is_active) : "1",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.name?.trim())        errs.name            = "College name is required.";
    if (!formData.university_id)       errs.university_id   = "University is required.";
    if (!formData.district_id)         errs.district_id     = "District is required.";
    if (!formData.college_type_id)     errs.college_type_id = "College type is required.";
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const buildBody = (formData) => ({
    name:               formData.name.trim(),
    college_type_id:    parseInt(formData.college_type_id),
    university_id:      parseInt(formData.university_id),
    district_id:        parseInt(formData.district_id),
    tuition_fee_details: formData.tuition_fee_details || null,
    has_boys_hostel:    parseInt(formData.has_boys_hostel)    || 0,
    has_girls_hostel:   parseInt(formData.has_girls_hostel)   || 0,
    has_mess:           parseInt(formData.has_mess)            || 0,
    has_transportation: parseInt(formData.has_transportation)  || 0,
    remarks:            formData.remarks || null,
    is_active:          parseInt(formData.is_active),
  });

  const createCollege = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: "POST", body: buildBody(formData) });
      showFlash("success", res.message || "College created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  const updateCollege = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body: buildBody(formData) });
      showFlash("success", res.message || "College updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    fetchFormOptions,
    fetchCollege,
    submitting,
    statusOptions,
    boolOptions,
    universityOptions,
    districtOptions,
    collegeTypeOptions,
    createCollege,
    updateCollege,
  };
}
