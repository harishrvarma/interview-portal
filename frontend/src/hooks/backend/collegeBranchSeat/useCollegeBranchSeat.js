import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/college-branch-seats";
const LIST_URL = "/college-branch-seats/list";

const EMPTY_SEAT = {
  college_id:                    "",
  branch_id:                     "",
  is_aicte_approved:             "1",
  intake_2026_27:                "0",
  management_seats_gujcet:       "0",
  management_seats_jee:          "0",
  management_seats_nri:          "0",
  gujcet_tfws:                   "0",
  government_seats_gujcet_total: "0",
  govt_bifurcation_sc:           "0",
  govt_bifurcation_sc_ph:        "0",
  govt_bifurcation_ews:          "0",
  govt_bifurcation_ews_ph:       "0",
  govt_bifurcation_st:           "0",
  govt_bifurcation_st_ph:        "0",
  govt_bifurcation_sebc:         "0",
  govt_bifurcation_sebc_ph:      "0",
  govt_bifurcation_ds:           "0",
  govt_bifurcation_open:         "0",
  govt_bifurcation_open_ph:      "0",
  nba_validity_date:             "",
};

export function useCollegeBranchSeat({ defaultSortBy = 'branch_seat_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "college_branch_seat_form",
    routeName: "college_branch_seat",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [aicteOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);
  const [collegeOptions, setCollegeOptions] = useState([]);
  const [branchOptions, setBranchOptions] = useState([]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({ ...EMPTY_SEAT });
    try {
      const res = await callApi("/college-course-branch-maps/options");
      setCollegeOptions(res.data?.collegeOptions || []);
      setBranchOptions(res.data?.branchOptions || []);
    } catch (err) {
      showFlash("error", "Failed to load form options.");
    }
  }, [core, showFlash]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const [res, optRes] = await Promise.all([
        callApi(`${BASE_URL}/${encryptedId}`),
        callApi("/college-course-branch-maps/options")
      ]);
      setCollegeOptions(optRes.data?.collegeOptions || []);
      setBranchOptions(optRes.data?.branchOptions || []);
      const r = res.data;
      core.setFormData({
        college_id:                    r.college_id != null ? String(r.college_id) : "",
        branch_id:                     r.branch_id  != null ? String(r.branch_id)  : "",
        is_aicte_approved:             r.is_aicte_approved != null ? String(r.is_aicte_approved) : "1",
        intake_2026_27:                r.intake_2026_27 != null ? String(r.intake_2026_27) : "0",
        management_seats_gujcet:       r.management_seats_gujcet       != null ? String(r.management_seats_gujcet) : "0",
        management_seats_jee:          r.management_seats_jee           != null ? String(r.management_seats_jee) : "0",
        management_seats_nri:          r.management_seats_nri           != null ? String(r.management_seats_nri) : "0",
        gujcet_tfws:                   r.gujcet_tfws                    != null ? String(r.gujcet_tfws) : "0",
        government_seats_gujcet_total: r.government_seats_gujcet_total  != null ? String(r.government_seats_gujcet_total) : "0",
        govt_bifurcation_sc:           r.govt_bifurcation_sc            != null ? String(r.govt_bifurcation_sc) : "0",
        govt_bifurcation_sc_ph:        r.govt_bifurcation_sc_ph         != null ? String(r.govt_bifurcation_sc_ph) : "0",
        govt_bifurcation_ews:          r.govt_bifurcation_ews           != null ? String(r.govt_bifurcation_ews) : "0",
        govt_bifurcation_ews_ph:       r.govt_bifurcation_ews_ph        != null ? String(r.govt_bifurcation_ews_ph) : "0",
        govt_bifurcation_st:           r.govt_bifurcation_st            != null ? String(r.govt_bifurcation_st) : "0",
        govt_bifurcation_st_ph:        r.govt_bifurcation_st_ph         != null ? String(r.govt_bifurcation_st_ph) : "0",
        govt_bifurcation_sebc:         r.govt_bifurcation_sebc          != null ? String(r.govt_bifurcation_sebc) : "0",
        govt_bifurcation_sebc_ph:      r.govt_bifurcation_sebc_ph       != null ? String(r.govt_bifurcation_sebc_ph) : "0",
        govt_bifurcation_ds:           r.govt_bifurcation_ds            != null ? String(r.govt_bifurcation_ds) : "0",
        govt_bifurcation_open:         r.govt_bifurcation_open          != null ? String(r.govt_bifurcation_open) : "0",
        govt_bifurcation_open_ph:      r.govt_bifurcation_open_ph       != null ? String(r.govt_bifurcation_open_ph) : "0",
        nba_validity_date:             r.nba_validity_date || "",
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const buildBody = (formData) => ({
    college_id:                    parseInt(formData.college_id),
    branch_id:                     parseInt(formData.branch_id),
    is_aicte_approved:             parseInt(formData.is_aicte_approved),
    intake_2026_27:                parseInt(formData.intake_2026_27) || 0,
    management_seats_gujcet:       parseInt(formData.management_seats_gujcet) || 0,
    management_seats_jee:          parseInt(formData.management_seats_jee) || 0,
    management_seats_nri:          parseInt(formData.management_seats_nri) || 0,
    gujcet_tfws:                   parseInt(formData.gujcet_tfws) || 0,
    government_seats_gujcet_total: parseInt(formData.government_seats_gujcet_total) || 0,
    govt_bifurcation_sc:           parseInt(formData.govt_bifurcation_sc) || 0,
    govt_bifurcation_sc_ph:        parseInt(formData.govt_bifurcation_sc_ph) || 0,
    govt_bifurcation_ews:          parseInt(formData.govt_bifurcation_ews) || 0,
    govt_bifurcation_ews_ph:       parseInt(formData.govt_bifurcation_ews_ph) || 0,
    govt_bifurcation_st:           parseInt(formData.govt_bifurcation_st) || 0,
    govt_bifurcation_st_ph:        parseInt(formData.govt_bifurcation_st_ph) || 0,
    govt_bifurcation_sebc:         parseInt(formData.govt_bifurcation_sebc) || 0,
    govt_bifurcation_sebc_ph:      parseInt(formData.govt_bifurcation_sebc_ph) || 0,
    govt_bifurcation_ds:           parseInt(formData.govt_bifurcation_ds) || 0,
    govt_bifurcation_open:         parseInt(formData.govt_bifurcation_open) || 0,
    govt_bifurcation_open_ph:      parseInt(formData.govt_bifurcation_open_ph) || 0,
    nba_validity_date:             formData.nba_validity_date || null,
  });

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.college_id) errs.college_id = "College is required.";
    if (!formData.branch_id)  errs.branch_id  = "Branch is required.";
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(BASE_URL, { method: "POST", body: buildBody(formData) });
      showFlash("success", res.message || "Branch seat created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  const updateRecord = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const res = await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body: buildBody(formData) });
      showFlash("success", res.message || "Branch seat updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  return { ...core, fetchFormOptions, fetchRecord, submitting, aicteOptions, collegeOptions, branchOptions, createRecord, updateRecord };
}
