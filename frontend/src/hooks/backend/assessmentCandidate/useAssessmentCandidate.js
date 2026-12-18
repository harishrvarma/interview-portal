import { useState, useCallback } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "/assessment-candidates";
const LIST_URL = "/assessment-candidates/list";

export function useAssessmentCandidate({ defaultSortBy = 'assessment_candidate_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({ baseUrl: LIST_URL, resourceUrl: BASE_URL, formId: "assessment_candidate_form", routeName: "assessment_candidates", defaultSortBy, defaultSortDir });
  const { showFlash } = useFlash();
  
  const [assessmentOptions, setAssessmentOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);

  const { setFilterValues, doFetch, itemsPerPage, orderBy, sortOrder } = core;

  const fetchInitialData = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const initialFilters = {};
    let hasParams = false;

    if (params.has("assessment_candidate_id")) {
      initialFilters.assessment_candidate_id = params.get("assessment_candidate_id").split(",");
      hasParams = true;
    }
    if (params.has("assessment_id")) {
      initialFilters.assessment_id = params.get("assessment_id").split(",");
      hasParams = true;
    }
    if (params.has("status_id")) {
      initialFilters.status_id = params.get("status_id").split(",");
      hasParams = true;
    }

    if (hasParams) {
      setFilterValues(initialFilters);
      await doFetch({
        page: 1,
        perPage: itemsPerPage,
        sortBy: orderBy,
        sortDir: sortOrder,
        filters: initialFilters
      }, false);
    } else {
      await core.fetchInitialData();
    }

    try {
      const optRes = await callApi(`${BASE_URL}/options`);
      if (optRes.data) {
        setAssessmentOptions(optRes.data.assessmentOptions || []);
        setStatusOptions(optRes.data.statusOptions || []);
      }
    } catch (err) {
      console.error(err);
    }
  }, [core, doFetch, setFilterValues, itemsPerPage, orderBy, sortOrder]);

  const updateStatus = useCallback(async (id, currentStatus) => {
    try {
      core.setLoading(true);
      const newStatus = currentStatus === 3 ? 4 : 3;
      const res = await callApi(`${BASE_URL}/update-status`, {
        method: "POST",
        body: {
          ids: [id],
          status: newStatus
        }
      });
      showFlash("success", res.message || "Status updated successfully.");
      await core.doFetch({
        page: core.currentPage,
        perPage: core.itemsPerPage,
        sortBy: core.orderBy,
        sortDir: core.sortOrder,
        filters: core.filterValues
      }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  return {
    ...core,
    fetchInitialData,
    assessmentOptions,
    statusOptions,
    updateStatus,
  };
}
