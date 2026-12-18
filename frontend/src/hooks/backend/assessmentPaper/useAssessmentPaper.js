import { useCallback } from "react";
import { useCore } from "@/hooks/backend/core/useCore";

const BASE_URL = "/assessment-papers";
const LIST_URL = "/assessment-papers/list";

export function useAssessmentPaper({ defaultSortBy = 'assessment_paper_id', defaultSortDir = 'DESC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "assessment_paper_form",
    routeName: "assessment_paper",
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

    if (params.has("assessment_paper_id")) {
      initialFilters.assessment_paper_id = params.get("assessment_paper_id").split(",");
      hasParams = true;
    }

    if (params.has("paper_id")) {
      initialFilters.paper_id = params.get("paper_id").split(",");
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
