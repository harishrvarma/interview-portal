import { useState, useEffect, useRef, useCallback } from "react";
import { callApi, ApiError } from "@/lib/api";
import coreConfig from "@/config/backend/core/grid";
import { encryptValue } from "@/utils/crypto";
import { useFlash } from "@/context/FlashContext";
import { useLocation } from "react-router-dom";

/**
 * Grid State Persistence Strategy
 * ─────────────────────────────────
 * sessionStorage is per-browser-tab, which satisfies:
 *   • Tab isolation  — each tab has independent state.
 *   • Case 3         — different-tab navigation doesn't affect current tab.
 *
 * We also store `last_active_grid` (the routeName of the last mounted grid).
 * On each grid mount we compare it to our own routeName:
 *   • Match  → we are returning to this grid from an add/edit page → RESTORE state (case 4)
 *   • No match → user navigated to a new/different grid → CLEAR state and update the key (case 2)
 * On unmount we leave `last_active_grid` unchanged so that returning from add/edit still finds it.
 */

const LAST_ACTIVE_GRID_KEY = "last_active_grid";

function getGridStorageKey(routeName) {
  return routeName ? `grid_state_${routeName}` : null;
}

function readPersistedState(routeName) {
  if (!routeName) return null;
  try {
    const lastGrid = sessionStorage.getItem(LAST_ACTIVE_GRID_KEY);
    if (lastGrid !== routeName) return null;          // different grid was last active → no restore
    const raw = sessionStorage.getItem(getGridStorageKey(routeName));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveGridState(routeName, state) {
  if (!routeName) return;
  try {
    sessionStorage.setItem(getGridStorageKey(routeName), JSON.stringify(state));
    sessionStorage.setItem(LAST_ACTIVE_GRID_KEY, routeName);
  } catch {
    // sessionStorage unavailable — silently ignore
  }
}

function clearGridState(routeName) {
  if (!routeName) return;
  try {
    sessionStorage.removeItem(getGridStorageKey(routeName));
  } catch {
    // ignore
  }
}

/**
 * Core hook — shared by all backend module hooks.
 * Manages: collection, pagination, sorting, filters,
 * delete/restore modals, mass actions, form state.
 */
export function useCore({
  baseUrl,
  resourceUrl,
  formId = "main_form",
  routeName = "",
  defaultSortBy = "",
  defaultSortDir = "DESC",
}) {
  const crudUrl = resourceUrl || baseUrl;
  const { showFlash } = useFlash();
  const location = useLocation();

  // ── Decide whether to restore persisted state ─────────────
  // This runs synchronously before any state initialisation so
  // useState can use the persisted values as initial values.
  const persistedState = readPersistedState(routeName);

  // Parse URL search parameters on initialization
  const getInitialFilterValues = () => {
    const searchParams = new URLSearchParams(location.search);
    const urlFilters = {};
    let hasUrlParams = false;

    // We treat 'services', 'is_active', and 'status' (and potentially any field ending in _id or ids) as multiselect array types
    const arrayFields = ['services', 'is_active', 'status', 'is_editable', 'is_selectable', 'allow_exam_entry'];

    for (const [key, val] of searchParams.entries()) {
      if (val !== undefined && val !== '') {
        hasUrlParams = true;
        if (arrayFields.includes(key) || key.endsWith('_id') || key.endsWith('_ids')) {
          urlFilters[key] = val.split(',');
        } else {
          urlFilters[key] = val;
        }
      }
    }
    if (hasUrlParams) {
      return urlFilters;
    }
    return persistedState?.filterValues || {};
  };

  const hasUrlFilters = () => {
    const searchParams = new URLSearchParams(location.search);
    for (const [key, val] of searchParams.entries()) {
      if (val !== undefined && val !== '') return true;
    }
    return false;
  };

  // ── Collection & UI ──────────────────────────────────────
  const [collection, setCollection] = useState([]);
  const [columns, setColumns] = useState([]);
  const [filters, setFilters] = useState([]);
  const [filterValues, setFilterValues] = useState(getInitialFilterValues());
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ── Form ─────────────────────────────────────────────────
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // ── Sorting ───────────────────────────────────────────────
  const [orderBy, setOrderBy] = useState(persistedState?.orderBy || defaultSortBy);
  const [sortOrder, setSortOrder] = useState(persistedState?.sortOrder || defaultSortDir.toLowerCase());

  // ── Pagination ────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(persistedState?.currentPage || 1);
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    if (persistedState?.itemsPerPage) {
      return persistedState.itemsPerPage;
    }
    const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.value) return Number(parsed.value);
      } catch {}
    }
    return coreConfig.defaultLimit;
  });
  const [limitOptions, setLimitOptions] = useState(() => {
    const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.options && Array.isArray(parsed.options)) {
          return parsed.options;
        }
      } catch {}
    }
    return coreConfig.limitOptions;
  });
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // ── Delete Modal ──────────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [showMassDeleteModal, setShowMassDeleteModal] = useState(false);

  // ── Restore Modal ─────────────────────────────────────────
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [itemToRestore, setItemToRestore] = useState(null);
  const [showMassRestoreModal, setShowMassRestoreModal] = useState(false);

  // ── Mass Select ───────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState([]);
  const [allSelected, setAllSelected] = useState(false);
  const [idsNotToDelete, setIdsNotToDelete] = useState([]);

  // ── Layer State (Slide-over Form) ─────────────────────────
  const [isLayerOpen, setIsLayerOpen] = useState(false);
  const [layerMode, setLayerMode] = useState("create"); // "create" | "edit"
  const [activeRecordId, setActiveRecordId] = useState(null);

  const openCreateLayer = () => {
    setLayerMode("create");
    setActiveRecordId(null);
    setIsLayerOpen(true);
  };

  const openEditLayer = (encryptedId) => {
    setLayerMode("edit");
    setActiveRecordId(encryptedId);
    setIsLayerOpen(true);
  };

  const [hasSavedInLayer, setHasSavedInLayer] = useState(false);

  const closeLayer = () => {
    setIsLayerOpen(false);
    setActiveRecordId(null);
    if (hasSavedInLayer) {
      fetchInitialData();
      setHasSavedInLayer(false);
    }
  };

  const isFirstRender = useRef(true);
  const abortControllerRef = useRef(null);

  // ── On Mount: register active grid / clear stale state ────
  useEffect(() => {
    isFirstRender.current = true;

    if (routeName) {
      const lastGrid = sessionStorage.getItem(LAST_ACTIVE_GRID_KEY);
      if (lastGrid && lastGrid !== routeName) {
        // User navigated to a different grid — wipe the previous grid's state
        clearGridState(lastGrid);
      }
      // Mark this grid as active (also clears old grid state above on next visit)
      sessionStorage.setItem(LAST_ACTIVE_GRID_KEY, routeName);
    }

    return () => {
      // On unmount — deliberately do NOT change last_active_grid.
      // This allows add/edit pages to come back and still see the grid's name,
      // so state is restored when the grid remounts.
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [routeName]);

  // ── Fetch default_page_limit configuration ───────────────
  useEffect(() => {
    const fetchLimitConfig = async () => {
      const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
      if (cached) return;

      try {
        const res = await callApi("/configs/details/default_page_limit");
        if (res.success && res.data) {
          const configVal = res.data.value;
          const configOpts = res.data.options;
          sessionStorage.setItem("default_page_limit_config", JSON.stringify({ value: configVal, options: configOpts }));
          localStorage.setItem("default_page_limit_config", JSON.stringify({ value: configVal, options: configOpts }));
          
          setLimitOptions(configOpts);
          if (!persistedState?.itemsPerPage) {
            setItemsPerPage(Number(configVal));
          }
        }
      } catch (err) {
        console.error("Failed to fetch default page limit config:", err);
      }
    };
    fetchLimitConfig();
  }, [persistedState?.itemsPerPage]);

  // ── Persist state on every change ────────────────────────
  useEffect(() => {
    saveGridState(routeName, {
      orderBy,
      sortOrder,
      currentPage,
      itemsPerPage,
      filterValues,
    });
  }, [routeName, orderBy, sortOrder, currentPage, itemsPerPage, filterValues]);

  // Refs always hold latest values — used to call doFetch directly without stale closures
  const sortOrderRef = useRef(sortOrder);
  const orderByRef = useRef(orderBy);
  const currentPageRef = useRef(currentPage);
  const filterValuesRef = useRef(filterValues);
  const itemsPerPageRef = useRef(itemsPerPage);
  sortOrderRef.current = sortOrder;
  orderByRef.current = orderBy;
  currentPageRef.current = currentPage;
  filterValuesRef.current = filterValues;
  itemsPerPageRef.current = itemsPerPage;

  const allVisibleIds = (collection?.data || [])
    .map((c) => c.id)
    .filter((id) => !idsNotToDelete.includes(id));

  const allVisibleSelected =
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => selectedIds.includes(id));

  // ── Core fetch — pagination/sort in query, filters in POST body ──
  const doFetch = useCallback(async ({ page, perPage, sortBy, sortDir, filters }, isRefetch = false) => {
    try {
      if (isRefetch) setTableLoading(true);
      else setLoading(true);

      let limitToUse = perPage;
      const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
      if (!cached) {
        try {
          const res = await callApi("/configs/details/default_page_limit");
          if (res.success && res.data) {
            const configVal = res.data.value;
            const configOpts = res.data.options;
            sessionStorage.setItem("default_page_limit_config", JSON.stringify({ value: configVal, options: configOpts }));
            localStorage.setItem("default_page_limit_config", JSON.stringify({ value: configVal, options: configOpts }));
            
            setLimitOptions(configOpts);
            limitToUse = Number(configVal);
            setItemsPerPage(limitToUse);
          }
        } catch (err) {
          console.error("Failed to fetch default page limit config inside doFetch:", err);
        }
      } else {
        try {
          const parsed = JSON.parse(cached);
          if (parsed.value && !persistedState?.itemsPerPage && perPage === coreConfig.defaultLimit) {
            limitToUse = Number(parsed.value);
            setItemsPerPage(limitToUse);
          }
        } catch {}
      }

      const params = new URLSearchParams({ page, limit: limitToUse, sort_by: sortBy, sort_dir: sortDir });

      // Serialize filter values: arrays → comma-separated strings
      const body = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (Array.isArray(v)) { if (v.length > 0) body[k] = v.join(","); }
        else if (v !== "" && v !== undefined) body[k] = v;
      });

      const res = await callApi(`${baseUrl}?${params}`, { method: "POST", body });
      const payload = res.data || res;
      const rows = payload.grid_rows || [];
      const pagination = payload.pagination || {};
      setCollection({ data: rows, show_archived_records: payload.show_archived_records });
      setTotalRecords(pagination.total_items || rows.length);
      setTotalPages(pagination.total_pages || 1);
      return res;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setTableLoading(false);
    }
  }, [baseUrl]);

  // ── Fetch Initial (called once on mount) ──────────────────
  const fetchInitialData = useCallback(async () => {
    isFirstRender.current = false;
    return await doFetch({
      page: currentPageRef.current,
      perPage: itemsPerPageRef.current,
      sortBy: orderByRef.current,
      sortDir: sortOrderRef.current,
      filters: filterValuesRef.current,
    });
  }, [doFetch]);

  // ── Filter / Search ───────────────────────────────────────
  const handleSearchFilters = useCallback(async () => {
    try {
      setShowSpinner(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        order_by: orderBy,
        dir: sortOrder,
      });

      const form = document.getElementById(formId);
      if (!form) return;
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.route_name = routeName;

      const data = await callApi(`${baseUrl}/filter?${params}`, {
        method: "POST",
        body: payload,
      });
      setCollection(data.collection || []);
      setTotalPages(data.pagination?.total_pages || 0);
      setFilters(data.filters || []);
      setTotalRecords(data.collection?.total || 0);
      setIdsNotToDelete([]);
      return data;
    } catch (err) {
      setError(err.message);
    } finally {
      setShowSpinner(false);
    }
  }, [baseUrl, currentPage, itemsPerPage, orderBy, sortOrder, formId, routeName]);

  // ── Filters ───────────────────────────────────────────────
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilterValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = (vals) => {
    setFilterValues(vals);
    setCurrentPage(1);
    doFetch({ page: 1, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: vals }, true);
  };

  const handleReset = () => {
    if (location.search) {
      window.history.replaceState({}, '', location.pathname);
    }
    setFilterValues({});
    setCurrentPage(1);
    doFetch({ page: 1, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: {} }, true);
  };

  const filterActive = Object.values(filterValues).some((v) =>
    Array.isArray(v) ? v.length > 0 : v !== "" && v !== undefined
  );

  // ── Pagination ────────────────────────────────────────────
  const handlePageChange = (page) => {
    setCurrentPage(page);
    doFetch({ page, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
  };

  const handleSort = (column) => {
    const newOrderBy = column;
    const newSortOrder = orderByRef.current === column
      ? (sortOrderRef.current === "asc" ? "desc" : "asc")
      : "asc";
    setOrderBy(newOrderBy);
    setSortOrder(newSortOrder);
    doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: newOrderBy, sortDir: newSortOrder, filters: filterValuesRef.current }, true);
  };

  const handleLimitChange = (newLimit) => {
    setItemsPerPage(newLimit);
    setCurrentPage(1);
    doFetch({ page: 1, perPage: newLimit, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
  };

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = (id) => {
    setItemToDelete(id);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    setShowDeleteModal(false);
    if (!itemToDelete) return;
    try {
      setShowSpinner(true);
      const res = await callApi(`${crudUrl}/${encryptValue(String(itemToDelete))}`, { method: "DELETE" });
      showFlash("success", res?.message || "Deleted successfully.");
      await doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setItemToDelete(null);
      setShowSpinner(false);
    }
  };

  const handleCancelDelete = () => {
    setItemToDelete(null);
    setShowDeleteModal(false);
  };

  // ── Status Toggle ─────────────────────────────────────────
  const updateStatus = async (id, status) => {
    try {
      setShowSpinner(true);
      const res = await callApi(`${crudUrl}/${encryptValue(String(id))}`, {
        method: "PUT",
        body: { status: status === 1 ? 0 : 1 },
      });
      showFlash("success", res?.message || "Status updated successfully.");
      await doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setShowSpinner(false);
    }
  };

  // ── Restore ───────────────────────────────────────────────
  const handleRestore = (id) => {
    setItemToRestore(id);
    setShowRestoreModal(true);
  };

  const handleConfirmRestore = async () => {
    setShowRestoreModal(false);
    if (!itemToRestore) return;
    try {
      setShowSpinner(true);
      const res = await callApi(`${crudUrl}/restore/${itemToRestore}`, { method: "POST" });
      showFlash("success", res?.message || "Restored successfully.");
      await doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setItemToRestore(null);
      setShowSpinner(false);
    }
  };

  const handleCancelRestore = () => {
    setItemToRestore(null);
    setShowRestoreModal(false);
  };

  // ── Mass Delete ───────────────────────────────────────────
  const handleMassDelete = () => setShowMassDeleteModal(true);
  const handleCancelMassDelete = () => setShowMassDeleteModal(false);

  const handleConfirmMassDelete = async () => {
    try {
      setShowMassDeleteModal(false);
      setShowSpinner(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        order_by: orderBy,
        dir: sortOrder,
      });
      const form = document.getElementById(formId);
      if (!form) return;
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.selectAll = allSelected ? 1 : 0;
      payload.idsToDelete = selectedIds.join(",");
      payload.idsNotToDelete = idsNotToDelete.join(",");

      const res = await callApi(`${crudUrl}/massDelete?${params}`, { method: "DELETE", body: payload });
      showFlash("success", res?.message || "Deleted successfully.");
      setSelectedIds([]);
      setAllSelected(false);
      await doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setShowSpinner(false);
    }
  };

  // ── Mass Restore ──────────────────────────────────────────
  const handleMassRestore = () => setShowMassRestoreModal(true);
  const handleCancelMassRestore = () => setShowMassRestoreModal(false);

  const handleConfirmMassRestore = async () => {
    try {
      setShowMassRestoreModal(false);
      setShowSpinner(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        order_by: orderBy,
        dir: sortOrder,
      });
      const form = document.getElementById(formId);
      if (!form) return;
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.selectAll = allSelected ? 1 : 0;
      payload.idsToRestore = selectedIds.join(",");
      payload.idsNotToRestore = idsNotToDelete.join(",");

      const res = await callApi(`${crudUrl}/massRestore?${params}`, { method: "POST", body: payload });
      showFlash("success", res?.message || "Restored successfully.");
      setSelectedIds([]);
      setAllSelected(false);
      await doFetch({ page: currentPageRef.current, perPage: itemsPerPage, sortBy: orderByRef.current, sortDir: sortOrderRef.current, filters: filterValuesRef.current }, true);
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      setShowSpinner(false);
    }
  };

  // ── Form Helpers ──────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e, url, { method = "POST", onSuccess } = {}) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setFormErrors({});
      const data = await callApi(url, { method, body: formData });
      showFlash("success", data.message || "Record updated successfully.");
      onSuccess?.(data);
      return data;
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        setFormErrors(err.errors);
      } else {
        showFlash("error", err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ── Checkbox Select ───────────────────────────────────────
  const toggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allVisibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...allVisibleIds])]);
    }
  };

  return {
    // state
    collection, columns, filters, statusOptions,
    loading, tableLoading, showSpinner, error, success,
    formData, formErrors, submitting,
    orderBy, sortOrder,
    currentPage, itemsPerPage, limitOptions, totalRecords, totalPages,
    showDeleteModal, itemToDelete,
    showMassDeleteModal,
    showRestoreModal, itemToRestore,
    showMassRestoreModal,
    selectedIds, allSelected, idsNotToDelete,
    allVisibleIds, allVisibleSelected,
    // setters
    setFormData, setFormErrors, setError, setSuccess, setLoading, setTableLoading,
    setCurrentPage, setItemsPerPage, setOrderBy, setSortOrder,
    setIdsNotToDelete, setSelectedIds, setAllSelected, setFilterValues,
    // actions
    doFetch, fetchInitialData, handleSearchFilters,
    handlePageChange, handleSort, handleLimitChange,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleFilterChange, handleSearch, handleReset,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    updateStatus,
    handleRestore, handleConfirmRestore, handleCancelRestore,
    handleMassDelete, handleConfirmMassDelete, handleCancelMassDelete,
    handleMassRestore, handleConfirmMassRestore, handleCancelMassRestore,
    handleInputChange, handleSubmit,
    toggleSelectId, toggleSelectAll,
    // Layer actions
    isLayerOpen, layerMode, activeRecordId,
    openCreateLayer, openEditLayer, closeLayer,
    hasSavedInLayer, setHasSavedInLayer,
    baseUrl,
  };
}
