import { useState, useCallback, useRef, useEffect } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

const BASE_URL = "/college-course-branch-maps";
const LIST_URL = "/college-course-branch-maps/list";

export function useCollegeCourseBranchMap({ defaultSortBy = 'branch_map_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "college_course_branch_map_form",
    routeName: "college_course_branch_maps",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();

  // ── Main Layer State ──────────────────────────────────────
  const [layerOpen, setLayerOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [activeMapId, setActiveMapId] = useState(null);

  // ── Child Layer States ────────────────────────────────────
  const [collegeLayerOpen, setCollegeLayerOpen] = useState(false);
  const [courseLayerOpen, setCourseLayerOpen] = useState(false);
  const [branchLayerOpen, setBranchLayerOpen] = useState(false);

  // ── Overlay Loader State ──────────────────────────────────
  const [apiLoading, setApiLoading] = useState(false);

  // ── Form State ────────────────────────────────────────────
  const [collegeId, setCollegeId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [branchIds, setBranchIds] = useState([]);
  const [errors, setErrors] = useState({});

  // ── Dropdown Options ──────────────────────────────────────
  const [colleges, setColleges] = useState([]);
  const [courses, setCourses] = useState([]);
  const [branches, setBranches] = useState([]);

  // ── Mapped Highlighting Lists ─────────────────────────────
  const [mappedCourseIds, setMappedCourseIds] = useState([]);
  const [mappedBranchIds, setMappedBranchIds] = useState([]);

  // ── Fetch all dropdown options ────────────────────────────
  const fetchOptions = useCallback(async (silent = false) => {
    if (!silent) setApiLoading(true);
    try {
      const res = await callApi(`${BASE_URL}/options`);
      if (res.data) {
        setColleges(res.data.collegeOptions || []);
        setCourses(res.data.courseOptions || []);
        setBranches(res.data.branchOptions || []);
      }
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      if (!silent) setApiLoading(false);
    }
  }, [showFlash]);

  // ── Fetch mapped courses when college changes ─────────────
  const loadMappedCourses = useCallback(async (selectedCollegeId) => {
    if (!selectedCollegeId) {
      setMappedCourseIds([]);
      return;
    }
    setApiLoading(true);
    try {
      const res = await callApi(`${BASE_URL}/relations?college_id=${selectedCollegeId}`);
      if (res.data) {
        setMappedCourseIds(res.data.mappedCourseIds || []);
      }
    } catch (err) {
      console.error("Failed to load mapped courses:", err);
    } finally {
      setApiLoading(false);
    }
  }, []);

  // ── Fetch mapped branches when college and course change ──
  const loadMappedBranches = useCallback(async (selectedCollegeId, selectedCourseId) => {
    if (!selectedCollegeId || !selectedCourseId) {
      setMappedBranchIds([]);
      return;
    }
    setApiLoading(true);
    try {
      const res = await callApi(`${BASE_URL}/relations?college_id=${selectedCollegeId}&course_id=${selectedCourseId}`);
      if (res.data) {
        const mapped = res.data.mappedBranchIds || [];
        setMappedBranchIds(mapped);
        setBranchIds(mapped.map(id => String(id)));
      }
    } catch (err) {
      console.error("Failed to load mapped branches:", err);
    } finally {
      setApiLoading(false);
    }
  }, []);

  // ── Trigger API Calls on Dropdown Changes ─────────────────
  useEffect(() => {
    if (collegeId) {
      loadMappedCourses(collegeId);
    } else {
      setMappedCourseIds([]);
    }
  }, [collegeId, loadMappedCourses]);

  useEffect(() => {
    if (collegeId && courseId) {
      loadMappedBranches(collegeId, courseId);
    } else {
      setMappedBranchIds([]);
    }
  }, [collegeId, courseId, loadMappedBranches]);

  // ── Open Add/Edit Layer ───────────────────────────────────
  const openAddLayer = () => {
    setEditMode(false);
    setActiveMapId(null);
    setCollegeId("");
    setCourseId("");
    setBranchIds([]);
    setErrors({});
    setMappedCourseIds([]);
    setMappedBranchIds([]);
    setLayerOpen(true);
    fetchOptions();
  };

  const openEditLayer = async (mappingRow) => {
    setEditMode(true);
    setActiveMapId(mappingRow.branch_map_id);
    const colId = String(mappingRow.college_id);
    const crsId = String(mappingRow.course_id);
    setCollegeId(colId);
    setCourseId(crsId);
    setErrors({});
    setLayerOpen(true);
    await fetchOptions();

    // Load all currently mapped branches for this college/course
    try {
      setApiLoading(true);
      const res = await callApi(`${BASE_URL}/relations?college_id=${colId}&course_id=${crsId}`);
      if (res.data && res.data.mappedBranchIds) {
        setBranchIds(res.data.mappedBranchIds.map(id => String(id)));
        setMappedBranchIds(res.data.mappedBranchIds);
      } else {
        setBranchIds([String(mappingRow.branch_id)]);
        setMappedBranchIds([mappingRow.branch_id]);
      }
    } catch (err) {
      console.error("Failed to load mapped branches:", err);
      setBranchIds([String(mappingRow.branch_id)]);
      setMappedBranchIds([mappingRow.branch_id]);
    } finally {
      setApiLoading(false);
    }
  };

  // ── Child Creation Success Refreshers ─────────────────────
  const onCollegeCreated = async (newCollege) => {
    await fetchOptions(true);
    if (newCollege && newCollege.college_id) {
      setCollegeId(String(newCollege.college_id));
      setCourseId("");
      setBranchIds([]);
    }
  };

  const onCourseCreated = async (newCourse) => {
    await fetchOptions(true);
    if (newCourse && newCourse.course_id) {
      setCourseId(String(newCourse.course_id));
      setBranchIds([]);
    }
  };

  const onBranchCreated = async (newBranch) => {
    await fetchOptions(true);
    if (newBranch && newBranch.branch_id) {
      setBranchIds([String(newBranch.branch_id)]);
    }
  };

  // ── Save Mapping ──────────────────────────────────────────
  const saveMapping = async (e, customShowFlash = null) => {
    e.preventDefault();
    const activeShowFlash = customShowFlash || showFlash;
    const newErrors = {};
    if (!collegeId) newErrors.college_id = "College is required.";
    if (!courseId)  newErrors.course_id  = "Course is required.";
    if (!branchIds || branchIds.length === 0) newErrors.branch_id = "Branch is required.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setApiLoading(true);
    try {
      if (editMode && activeMapId) {
        const body = {
          college_id: parseInt(collegeId),
          course_id: parseInt(courseId),
          branch_ids: branchIds.map(bid => parseInt(bid))
        };
        const encryptedId = encryptValue(String(activeMapId));
        await callApi(`${BASE_URL}/${encryptedId}`, { method: "PUT", body });
        activeShowFlash("success", "Mapping updated successfully.");
      } else {
        const body = {
          college_id: parseInt(collegeId),
          course_id: parseInt(courseId),
          branch_ids: branchIds.map(bid => parseInt(bid))
        };
        await callApi(BASE_URL, { method: "POST", body });
        activeShowFlash("success", "Mappings created successfully.");
      }

      setLayerOpen(false);
      // Reload Grid
      await core.doFetch({
        page: core.currentPage,
        perPage: core.itemsPerPage,
        sortBy: core.orderBy,
        sortDir: core.sortOrder,
        filters: core.filterValues
      }, true);
    } catch (err) {
      if (err.errors) {
        setErrors(err.errors);
      } else {
        activeShowFlash("error", err.message);
      }
    } finally {
      setApiLoading(false);
    }
  };

  return {
    ...core,
    layerOpen,
    setLayerOpen,
    editMode,
    activeMapId,
    collegeId,
    setCollegeId,
    courseId,
    setCourseId,
    branchIds,
    setBranchIds,
    errors,
    setErrors,
    colleges,
    courses,
    branches,
    mappedCourseIds,
    mappedBranchIds,
    openAddLayer,
    openEditLayer,
    saveMapping,

    // Child layer controls
    collegeLayerOpen,
    setCollegeLayerOpen,
    courseLayerOpen,
    setCourseLayerOpen,
    branchLayerOpen,
    setBranchLayerOpen,

    // Success call backs
    onCollegeCreated,
    onCourseCreated,
    onBranchCreated,

    // Loader controls
    apiLoading,
    setApiLoading,
  };
}
