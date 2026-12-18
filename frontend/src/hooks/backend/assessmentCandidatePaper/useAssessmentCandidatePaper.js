import { useEffect, useCallback } from "react";
import { useCore } from "@/hooks/backend/core/useCore";

const BASE_URL = "/assessment-candidate-papers";
const LIST_URL = "/assessment-candidate-papers/list";

export function useAssessmentCandidatePaper({ defaultSortBy = 'candidate_paper_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_candidate_paper_form",
    routeName: "assessment_candidate_paper",
    defaultSortBy,
    defaultSortDir
  });

  const { setFilterValues, doFetch, itemsPerPage, orderBy, sortOrder } = core;

  const fetchInitialData = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const initialFilters = {};
    let hasParams = false;

    if (params.has("assessment_id")) {
      initialFilters.assessment_id = params.get("assessment_id").split(",");
      hasParams = true;
    }
    if (params.has("paper_id")) {
      initialFilters.paper_id = params.get("paper_id").split(",");
      hasParams = true;
    }
    if (params.has("candidate_paper_status_id")) {
      initialFilters.candidate_paper_status_id = params.get("candidate_paper_status_id").split(",");
      hasParams = true;
    }

    if (hasParams) {
      setFilterValues(initialFilters);
      return await doFetch({
        page: 1,
        perPage: itemsPerPage,
        sortBy: orderBy,
        sortDir: sortOrder,
        filters: initialFilters
      }, false);
    } else {
      return await core.fetchInitialData();
    }
  }, [doFetch, setFilterValues, itemsPerPage, orderBy, sortOrder, core]);

  return {
    ...core,
    fetchInitialData
  };
}
