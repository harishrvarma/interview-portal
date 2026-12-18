import { useState, useEffect, useCallback, useRef } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import Pagination from "@/components/backend/core/grid/Pagination";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import MassActionPanel from "@/components/backend/core/grid/MassActionPanel";
import MassActionModal from "@/components/backend/core/grid/MassActionModal";
import SortIcon from "@/components/backend/core/grid/SortIcon";
import FilterPanel from "@/components/backend/core/grid/FilterPanel";
import ColumnFilterPopover from "@/components/backend/core/grid/ColumnFilterPopover";
import ColumnSelector from "@/components/backend/core/grid/ColumnSelector";
import RowActions from "@/components/backend/core/grid/RowActions";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/backend/core/grid/Table";
import Layer from "@/components/backend/core/Layer";
import Alert from "@/components/backend/core/Alert";
import { FlashProvider, useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { exportGridToCsv } from "@/utils/export";

function LayerFlashAlert() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;
  return (
    <div className="mb-4">
      <Alert
        key={flash.timestamp}
        type={flash.type}
        message={flash.message}
        onClose={clearFlash}
      />
    </div>
  );
}

/**
 * Grid
 *
 * A fully reusable data grid. All feature flags default to true so existing
 * grids work without changes; set a flag to false to hide that feature.
 *
 * ── Page header ──────────────────────────────────────────────────────────────
 * @prop {string}   title              Page title shown in the header
 * @prop {string}   [actionLabel]      "+ Add" button label (omit to hide)
 * @prop {string}   [actionTo]         Route for the "+ Add" button
 *
 * ── Feature flags ────────────────────────────────────────────────────────────
 * @prop {boolean}  [showColumnSelector=true]  Show column selector icon
 * @prop {boolean}  [showFilter=true]          Show filter icon
 * @prop {boolean}  [showMassAction=true]       Show mass action icon (auto-hidden when no massactions)
 * @prop {boolean}  [showPagination=true]       Show pagination bar
 * @prop {boolean}  [showRowActions=true]       Show Actions column in each row
 * @prop {boolean}  [showSearch=true]           Show Search button
 * @prop {boolean}  [showReset=true]            Show Reset button
 * @prop {boolean}  [showTotalRecords=true]     Show "Total: N records" footer
 *
 * ── Data ─────────────────────────────────────────────────────────────────────
 * @prop {object[]} rows               Array of row data objects
 * @prop {object[]} allColumns         All column definitions from entity config
 * @prop {string[]} visibleColumns     Currently visible column codes
 * @prop {string[]} defaultColumns     Default column codes (used on reset)
 * @prop {object[]} massactions        Massaction definitions from entity config
 * @prop {function} setVisibleColumns  Setter for visibleColumns
 *
 * ── Sorting ───────────────────────────────────────────────────────────────────
 * @prop {string}   orderBy            Current sort column
 * @prop {string}   sortOrder          "asc" | "desc"
 * @prop {function} onSort             (columnCode) => void
 *
 * ── Pagination ────────────────────────────────────────────────────────────────
 * @prop {number}   currentPage
 * @prop {number}   totalPages
 * @prop {number}   totalRecords
 * @prop {number}   itemsPerPage
 * @prop {function} onPageChange       (page) => void
 * @prop {function} onLimitChange      (limit) => void
 *
 * ── Loading / alerts ─────────────────────────────────────────────────────────
 * @prop {boolean}  loading            Full-page spinner (initial load)
 * @prop {boolean}  tableLoading       In-table spinner (refetch)
 * @prop {string}   error              Error alert message
 * @prop {string}   success            Success alert message
 * @prop {function} onErrorClose       () => void
 * @prop {function} onSuccessClose     () => void
 *
 * ── Filters ───────────────────────────────────────────────────────────────────
 * @prop {object[]} filterFields       Filter field definitions
 * @prop {object}   filterValues       Committed filter values
 * @prop {boolean}  filterOpen         Whether filter panel is open
 * @prop {boolean}  filterActive       Whether any filter is applied
 * @prop {function} setFilterOpen      (bool) => void
 * @prop {function} onSearch           (filterDraft) => void  called on Search click
 * @prop {function} onReset            () => void             called on Reset click
 *
 * ── Row actions ───────────────────────────────────────────────────────────────
 * @prop {function} [getEditTo]        (row) => routeString   omit to hide edit icon
 * @prop {function} [onDeleteRow]      (row) => void          omit to hide delete icon
 * @prop {function} [renderRowActions] (row) => ReactNode     extra custom actions per row
 *
 * ── Grouped rows ─────────────────────────────────────────────────────────────
 * @prop {string}   [groupBy]           Row field to group by (e.g. "view_id").
 *                                      When set, consecutive rows with the same
 *                                      value are merged into a rowSpan group.
 * @prop {string[]} [groupSpanColumns]  Column codes whose cells span the whole
 *                                      group (rendered only on the first row).
 *                                      The Actions column always spans too.
 *
 * @prop {function} [renderCell]       (columnCode, row) => ReactNode  custom cell renderer
 *
 * ── Delete modal ──────────────────────────────────────────────────────────────
 * @prop {boolean}  showDeleteModal
 * @prop {string}   [deleteModalTitle="Delete"]
 * @prop {string}   [deleteModalMessage="Are you sure?"]
 * @prop {function} onConfirmDelete
 * @prop {function} onCancelDelete
 *
 * ── Mass action callbacks ─────────────────────────────────────────────────────
 * @prop {function} onMassActionSuccess  () => void  refresh grid after massaction
 * @prop {function} onMassActionError    (msg) => void
 */
const DEFAULT_LIMIT_OPTIONS = [10, 20, 30, 50, 100, 200, 500];

export default function Grid({
  // header
  title,
  actionLabel,
  actionTo,
  actionOnClick,
  extraActions,

  // feature flags
  showColumnSelector = true,
  showFilter = true,
  showMassAction = true,
  showPagination = true,
  showRowActions = true,
  showSearch = true,
  showReset = true,
  showTotalRecords = true,
  showDownload = true,
  onDownload,
  fetchUrl,

  // data
  rows = [],
  allColumns = [],
  visibleColumns = [],
  defaultColumns = [],
  massactions = [],
  setVisibleColumns,

  // sorting
  orderBy,
  sortOrder,
  onSort,

  // pagination
  currentPage,
  totalPages,
  totalRecords,
  itemsPerPage,
  onPageChange,
  onLimitChange,
  limitOptions = DEFAULT_LIMIT_OPTIONS,

  // loading / alerts
  loading,
  tableLoading,
  showSpinner = false,
  error,
  success,
  onErrorClose,
  onSuccessClose,

  // filters
  filterValues = {},
  filterOpen,
  filterActive,
  setFilterOpen,
  onSearch,
  onReset,

  // row actions
  getEditTo,
  onEditRow,
  onDeleteRow,
  renderRowActions,
  isEditDisabled,
  isDeleteDisabled,
  deleteDisabledTooltip,
  rowActionVariant = "boxed",

  // cell rendering
  renderCell,

  // grouping
  groupBy,
  groupSpanColumns = [],
  subGroupBy,
  subGroupSpanColumns = [],

  // delete modal
  showDeleteModal,
  deleteModalTitle = "Delete",
  deleteModalMessage = "Are you sure you want to delete this record? This action cannot be undone.",
  onConfirmDelete,
  onCancelDelete,

  // mass action callbacks
  onMassActionSuccess,
  onMassActionError,

  // Layer forms
  // Layer forms
  FormComponent,
  showFormInLayer = true,
  getRecordId,
  onFormSaveSuccess,
  layerWidthClass = "max-w-4xl",
  layerMinWidth,
  renderHeaderActions,
  showAddInEditLayer = false,
  editRecordId,
  onEditRecordIdClose,
  duplicateRecordId,
  onDuplicateRecordIdClose,
}) {
  usePageTitle(title);

  const [columnSelectorOpen, setColumnSelectorOpen] = useState(false);
  const [massActionOpen, setMassActionOpen] = useState(false);
  const [activeHeaderFilterCol, setActiveHeaderFilterCol] = useState(null);
  const [activeHeaderFilterEl, setActiveHeaderFilterEl] = useState(null);
  const [popoverPos, setPopoverPos] = useState({});

  const handleColumnHeaderClick = (e, colCode) => {
    if (e.target.closest('[data-sort-trigger]') || e.target.closest('[data-resize-handle]')) {
      return;
    }
    if (activeHeaderFilterCol === colCode) {
      setActiveHeaderFilterCol(null);
      setActiveHeaderFilterEl(null);
    } else {
      // e.currentTarget is the EXACT element clicked (the filter button or header cell)
      const btnEl = e.currentTarget;
      const thEl = btnEl.closest('th') || btnEl;
      const thRect = thEl.getBoundingClientRect();
      const popoverWidth = 320;

      const colObj = activeColumns.find(c => c.column_code === colCode);
      const isRight = colObj?.alignment?.toLowerCase() === 'right';

      let leftPos = isRight ? (thRect.right - popoverWidth) : thRect.left;
      if (leftPos + popoverWidth > window.innerWidth - 16) {
        leftPos = window.innerWidth - popoverWidth - 16;
      }
      leftPos = Math.max(16, leftPos);

      setPopoverPos({
        top: thRect.bottom + 14,
        left: leftPos,
      });
      setActiveHeaderFilterEl(thEl);
      setActiveHeaderFilterCol(colCode);
    }
  };

  const handleColumnFilterApply = (colCode, newValue) => {
    const updated = { ...filterDraft, [colCode]: newValue };
    if (newValue === "" || newValue === null || (Array.isArray(newValue) && newValue.length === 0)) {
      delete updated[colCode];
    }
    setFilterDraft(updated);
    onSearch?.(updated);
  };

  const handleColumnFilterClear = (colCode) => {
    const updated = { ...filterDraft };
    delete updated[colCode];
    setFilterDraft(updated);
    onSearch?.(updated);
  };

  const [localLimitOptions, setLocalLimitOptions] = useState(() => {
    if (limitOptions && limitOptions !== DEFAULT_LIMIT_OPTIONS) {
      return limitOptions;
    }
    const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.options && Array.isArray(parsed.options)) {
          return parsed.options;
        }
      } catch {}
    }
    return DEFAULT_LIMIT_OPTIONS;
  });

  useEffect(() => {
    const cached = sessionStorage.getItem("default_page_limit_config") || localStorage.getItem("default_page_limit_config");
    if (!cached) {
      callApi("/configs/details/default_page_limit")
        .then((res) => {
          if (res.success && res.data) {
            sessionStorage.setItem("default_page_limit_config", JSON.stringify({
              value: res.data.value,
              options: res.data.options
            }));
            localStorage.setItem("default_page_limit_config", JSON.stringify({
              value: res.data.value,
              options: res.data.options
            }));
            setLocalLimitOptions(res.data.options);
          }
        })
        .catch((err) => console.error("Grid failed to fetch limit config:", err));
    } else {
      try {
        const parsed = JSON.parse(cached);
        if (parsed.options) {
          setLocalLimitOptions(parsed.options);
        }
      } catch {}
    }
  }, []);

  const optionsToUse = (limitOptions && limitOptions !== DEFAULT_LIMIT_OPTIONS) ? limitOptions : localLimitOptions;

  // ── Column widths (resizable) ───────────────────────────────────────
  const colWidthsKey = `grid_colwidths_${typeof window !== 'undefined' ? window.location.pathname : ''}`;
  const [colWidths, setColWidths] = useState(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem(colWidthsKey));
      if (stored && typeof stored === 'object') {
        const cleaned = {};
        Object.entries(stored).forEach(([k, v]) => {
          if (v && v !== 150) cleaned[k] = v;
        });
        return cleaned;
      }
      return {};
    } catch { return {}; }
  });
  const colWidthsRef = useRef(colWidths);
  colWidthsRef.current = colWidths;

  useEffect(() => {
    try { sessionStorage.setItem(colWidthsKey, JSON.stringify(colWidths)); } catch { }
  }, [colWidths, colWidthsKey]);

  useEffect(() => {
    if (allColumns && allColumns.length > 0) {
      setColWidths(prev => {
        let changed = false;
        const next = { ...prev };
        allColumns.forEach(col => {
          if (col.column_width && col.column_width !== 150 && next[col.column_code] === undefined) {
            next[col.column_code] = col.column_width;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [allColumns]);

  const getColDefaultWidth = useCallback((colCode = "") => {
    const code = colCode.toLowerCase();
    if (code === "id") return 60;
    if (code.endsWith("_id")) return 90;
    if (code.includes("status") || code.includes("active") || code === "is_active") return 95;
    if (code.includes("date") || code.includes("time") || code.includes("_at")) return 115;
    if (code.includes("type") || code.includes("category")) return 110;
    if (code === "url_key" || code.includes("key")) return 110;
    return 140;
  }, []);

  const handleResizeStart = useCallback((e, colCode) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const thElement = e.currentTarget.closest('th') || e.currentTarget.parentElement;
    const currentActualWidth = thElement ? Math.round(thElement.getBoundingClientRect().width) : 0;
    const startWidth = colWidthsRef.current[colCode] || currentActualWidth || getColDefaultWidth(colCode);

    const onMouseMove = (moveEvent) => {
      const newWidth = Math.min(450, Math.max(36, startWidth + (moveEvent.clientX - startX)));
      setColWidths(prev => ({ ...prev, [colCode]: newWidth }));
    };
    const onMouseUp = (upEvent) => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      const finalWidth = Math.min(450, Math.max(36, startWidth + (upEvent.clientX - startX)));
      const firstCol = allColumns.find(c => c.entity_id);
      const entityId = firstCol?.entity_id;
      const colObj = allColumns.find(c => c.column_code === colCode);
      if (entityId && colObj) {
        callApi("/columns/positions", {
          method: "PUT",
          body: {
            entity_id: entityId,
            positions: [
              {
                column_code: colCode,
                position: colObj.position || 0,
                column_width: Math.round(finalWidth),
              }
            ]
          }
        }).catch(err => console.error("Failed to save column width:", err));
      }
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [getColDefaultWidth, allColumns]);

  const handleResetColWidth = useCallback((colCode) => {
    setColWidths(prev => { const n = { ...prev }; delete n[colCode]; return n; });
  }, []);

  let parentFlash = null;
  try {
    parentFlash = useFlash();
  } catch (e) { }
  const [selectionType, setSelectionType] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [localSpinner, setLocalSpinner] = useState(false);
  const [modalAction, setModalAction] = useState(null);
  const [modalSelectedIds, setModalSelectedIds] = useState([]);
  const [filterDraft, setFilterDraft] = useState({});
  const [pendingColumns, setPendingColumns] = useState(null);

  // ── Layer State (Slide-over Form) ─────────────────────────
  const [isLayerOpen, setIsLayerOpen] = useState(false);
  const [layerMode, setLayerMode] = useState("create"); // "create" | "edit"
  const [activeRecordId, setActiveRecordId] = useState(null);
  const [hasSavedInLayer, setHasSavedInLayer] = useState(false);
  const [customCloseHandler, setCustomCloseHandler] = useState(null);

  const handleOpenCreateLayer = () => {
    setCustomCloseHandler(null);
    setLayerMode("create");
    setActiveRecordId(null);
    setIsLayerOpen(true);
    setHasSavedInLayer(false);
  };

  const handleOpenEditLayer = (encryptedId) => {
    setCustomCloseHandler(null);
    setLayerMode("edit");
    setActiveRecordId(encryptedId);
    setIsLayerOpen(true);
    setHasSavedInLayer(false);
  };

  useEffect(() => {
    if (editRecordId) {
      handleOpenEditLayer(editRecordId);
    }
  }, [editRecordId]);

  useEffect(() => {
    if (duplicateRecordId) {
      setCustomCloseHandler(null);
      setLayerMode("create");
      setActiveRecordId(null);
      setIsLayerOpen(true);
      setHasSavedInLayer(false);
    }
  }, [duplicateRecordId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "add") {
      handleOpenCreateLayer();
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  const handleCloseLayer = () => {
    setIsLayerOpen(false);
    setActiveRecordId(null);
    setCustomCloseHandler(null);
    if (hasSavedInLayer) {
      onFormSaveSuccess?.();
    }
    setHasSavedInLayer(false);
    onEditRecordIdClose?.();
    onDuplicateRecordIdClose?.();
  };

  const handleFormSuccess = (saveMode = "save", message) => {
    if (saveMode === "save") {
      if (message && parentFlash) {
        const msgStr = typeof message === "string" ? message : (message?.message || message?.msg || "Record updated successfully.");
        parentFlash.showFlash("success", msgStr);
      }
      onFormSaveSuccess?.();
      setIsLayerOpen(false);
      setActiveRecordId(null);
      setHasSavedInLayer(false);
      onEditRecordIdClose?.();
    } else {
      setHasSavedInLayer(true);
    }
  };

  // Keep draft in sync when committed values reset externally
  useEffect(() => { setFilterDraft(filterValues); }, [filterValues]);

  // Init pendingColumns once visibleColumns loads
  useEffect(() => {
    if (visibleColumns.length && pendingColumns === null) setPendingColumns(visibleColumns);
  }, [visibleColumns]);

  const activeColumns = allColumns.filter((c) => visibleColumns.includes(c.column_code) && Number(c.is_enabled) === 1);
  const filterFields = allColumns
    .filter((c) => Number(c.is_enabled) === 1)
    .map((c) => ({
      name: c.column_code,
      label: c.column_label,
      type: c.filter_component || 'text',
      options: c.options || [],
      is_static: c.is_static,
      entity_id: c.entity_id,
      is_enabled: c.is_enabled,
      is_filtrable: c.is_filtrable,
      group_name: c.group_name,
      group_position: c.group_position,
      dependencies: c.dependencies || [],
    }));

  // ── Active filter chips computation ───────────────────────────────────────
  const isFilterValueActive = (val) => {
    if (val === null || val === undefined || val === '') return false;
    if (Array.isArray(val)) return val.length > 0;
    return true;
  };

  const activeFilterChips = filterFields
    .filter((f) => isFilterValueActive(filterValues[f.name]))
    .map((f) => {
      const rawVal = filterValues[f.name];
      let displayVal = rawVal;
      // For select/multiselect, resolve label from options
      if (f.options && f.options.length > 0) {
        if (Array.isArray(rawVal)) {
          const labels = rawVal
            .map((v) => f.options.find((o) => String(o.value) === String(v))?.label || v)
            .filter(Boolean);
          displayVal = labels.join(', ');
        } else {
          displayVal = f.options.find((o) => String(o.value) === String(rawVal))?.label || rawVal;
        }
      }
      return { name: f.name, label: f.label, displayVal: String(displayVal) };
    });

  // Set of column codes that have an active filter
  const activeFilterCodes = new Set(activeFilterChips.map((c) => c.name));
  const showCheckboxes = massActionOpen;
  const hasRowActions = showRowActions;
  const colSpan = activeColumns.length + (showCheckboxes ? 1 : 0) + (hasRowActions ? 1 : 0);

  // ── Selection helpers ──────────────────────────────────────────────────────
  const allRowIds = Array.from(new Set(rows.map((r) => r?.id).filter((id) => id !== undefined && id !== null && id !== "")));
  const allSelected = allRowIds.length > 0 && allRowIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setIsAllSelected(false);
      setSelectedIds((prev) => prev.filter((id) => !allRowIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev.filter(id => id !== undefined && id !== null && id !== ""), ...allRowIds])));
    }
  };

  const toggleSelectId = (id) => {
    if (id === undefined || id === null || id === "") return;
    if (selectionType === "single") {
      setSelectedIds(selectedIds.includes(id) ? [] : [id]);
    } else {
      setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
    }
  };

  const handleSelectAll = () => {
    setIsAllSelected(true);
    setSelectedIds(allRowIds);
  };

  const handleSelectNone = () => {
    setIsAllSelected(false);
    setSelectedIds([]);
  };

  const handleVisibleAll = () => {
    setSelectedIds((prev) => Array.from(new Set([...prev.filter(id => id !== undefined && id !== null && id !== ""), ...allRowIds])));
  };

  const handleVisibleNone = () => {
    setIsAllSelected(false);
    setSelectedIds((prev) => prev.filter((id) => !allRowIds.includes(id)));
  };

  // ── Search / Reset ────────────────────────────────────────────────────────
  const handleSearchClick = () => {
    if (setVisibleColumns && pendingColumns) setVisibleColumns(pendingColumns);
    const cleanedFilters = { ...filterDraft };
    allColumns.forEach((c) => {
      if (Number(c.is_filtrable) === 0 && c.column_code in cleanedFilters) {
        delete cleanedFilters[c.column_code];
      }
    });
    onSearch?.(cleanedFilters);
  };

  const handleResetClick = () => {
    setFilterDraft({});
    setPendingColumns(defaultColumns);
    if (setVisibleColumns) setVisibleColumns(defaultColumns);
    onReset?.();
  };

  // ── Mass action toggle ────────────────────────────────────────────────────
  const handleMassActionToggle = () => {
    setMassActionOpen((p) => !p);
    setSelectionType(null);
    setSelectedIds([]);
    setIsAllSelected(false);
  };

  const handleDownloadCsv = async () => {
    if (onDownload) {
      onDownload();
      return;
    }
    try {
      setLocalSpinner(true);
      await exportGridToCsv({
        fetchUrl,
        filterValues,
        orderBy,
        sortOrder,
        allColumns: activeColumns,
        visibleColumns: activeColumns.map(c => c.column_code),
        selectedIds,
        groupBy,
        groupSpanColumns,
        entityName: title || "export",
        renderCell,
      });
      parentFlash?.showFlash?.("success", "Export started — your CSV file is downloading.");
    } catch (err) {
      parentFlash?.showFlash?.("error", err.message || "Export failed.");
    } finally {
      setLocalSpinner(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center bg-white border border-gray-200 rounded-lg shadow-sm">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="relative bg-white border border-gray-200 rounded-lg shadow-sm p-4">
      {(showSpinner || localSpinner) && <Spinner fullScreen />}
      <style>{`
        .table-fixed tr:hover td {
          background-color: rgb(249, 250, 251) !important;
        }
      `}</style>
      <PageHeader
        title={title}
        actionLabel={actionLabel}
        actionTo={showFormInLayer && FormComponent ? undefined : actionTo}
        actionOnClick={showFormInLayer && FormComponent ? handleOpenCreateLayer : actionOnClick}
        onColumnSelector={showColumnSelector ? () => setColumnSelectorOpen((p) => !p) : undefined}
        columnSelectorActive={columnSelectorOpen}
        onFilter={showFilter ? () => setFilterOpen((p) => !p) : undefined}
        filterActive={filterOpen || filterActive}
        onMassAction={showMassAction && massactions.length > 0 ? handleMassActionToggle : undefined}
        massActionActive={massActionOpen}
        onDownload={handleDownloadCsv}
        showDownload={showDownload}
        renderHeaderActions={renderHeaderActions}
        extraActions={extraActions}
      />

      {/* ── Column Selector ──────────────────────────────────────────────── */}
      {showColumnSelector && (
        <ColumnSelector
          open={columnSelectorOpen}
          columns={allColumns}
          visibleColumns={visibleColumns}
          pending={pendingColumns || visibleColumns}
          onPendingChange={setPendingColumns}
          onSubmit={handleSearchClick}
        />
      )}

      {/* ── Filter Panel ─────────────────────────────────────────────────── */}
      {showFilter && (
        <FilterPanel
          open={filterOpen}
          fields={filterFields}
          values={filterDraft}
          pendingColumns={pendingColumns || visibleColumns}
          onChange={setFilterDraft}
          onSearch={handleSearchClick}
          onReset={handleResetClick}
        />
      )}

      {/* ── Active Filter Chips Bar ──────────────────────────────────────── */}
      {activeFilterChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 py-2 border-b border-amber-100 bg-amber-50/50">
          <span className="text-xs font-semibold text-amber-700 flex-shrink-0">Active filters:</span>
          {activeFilterChips.map((chip) => (
            <span
              key={chip.name}
              className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200"
            >
              <span className="font-semibold">{chip.label}:</span>
              <span className="max-w-[120px] truncate" title={chip.displayVal}>{chip.displayVal}</span>
              <button
                type="button"
                title={`Remove ${chip.label} filter`}
                onClick={() => {
                  const updated = { ...filterDraft };
                  delete updated[chip.name];
                  setFilterDraft(updated);
                  onSearch?.(updated);
                }}
                className="ml-0.5 rounded-sm w-4 h-4 flex items-center justify-center hover:bg-amber-300 transition-colors text-amber-700 hover:text-amber-900 flex-shrink-0"
              >
                ✕
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => {
              setFilterDraft({});
              onReset?.();
            }}
            className="ml-1 text-xs font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2 transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      {/* ── Mass Action Panel ────────────────────────────────────────────── */}
      {showMassAction && (
        <MassActionPanel
          open={massActionOpen}
          massactions={massactions}
          selectedIds={selectedIds}
          onSelectionTypeChange={(type) => {
            if (selectionType !== type) {
              setSelectionType(type);
              if (type === "single" && selectedIds.length > 1) {
                setSelectedIds([selectedIds[0]]);
              }
            }
          }}
          isAllSelected={isAllSelected}
          onSuccess={(msg) => { setSelectedIds([]); setIsAllSelected(false); onMassActionSuccess?.(msg); }}
          onOpenModal={(action, ids) => { setModalAction(action); setModalSelectedIds(ids); }}
          onError={onMassActionError}
        />
      )}

      {/* ── Table ────────────────────────────────────────────────────────── */}
      <div className="rounded-lg border border-gray-200 bg-white">
        {/* ── Top Pagination & Total Records Bar (attached directly to table, always static on right) ── */}
        {(showTotalRecords || (showPagination && totalRecords > 0)) && (
          <div className="flex items-center justify-end px-4 py-2 border-b border-gray-200 bg-gray-50/40 text-xs rounded-t-lg">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              itemsPerPage={itemsPerPage}
              onLimitChange={onLimitChange}
              limitOptions={optionsToUse}
              showPagination={showPagination && totalRecords > 0}
              showTotalRecords={showTotalRecords}
              totalRecords={totalRecords}
              showSelectionControls={massActionOpen}
              onSelectAll={handleSelectAll}
              onSelectNone={handleSelectNone}
              onVisibleAll={handleVisibleAll}
              onVisibleNone={handleVisibleNone}
              selectedCount={selectedIds.length}
              isAllSelected={isAllSelected}
            />
          </div>
        )}
        
        {/* ── Scrollable Table Wrapper ────────────────────────────────────── */}
        <div className="overflow-x-auto">
          {(() => {
            const getEffectiveColWidth = (col) => {
              const custom = colWidths[col.column_code];
              if (custom && custom !== 150) return custom;
              if (col.column_width && col.column_width !== 150) return col.column_width;
              return getColDefaultWidth(col.column_code);
            };

            const colgroup = [
              ...(showCheckboxes ? [{ key: '__cb', width: 40 }] : []),
              ...activeColumns.map(col => ({ key: col.column_code, width: getEffectiveColWidth(col) })),
              ...(hasRowActions ? [{ key: '__actions' }] : []),
            ];
            const tableWidth = colgroup.reduce((sum, item) => sum + item.width, 0);

            return (
              <Table colgroup={colgroup} style={{ width: "100%" }}>
                {(() => {
                  // ── Column group header computation ──────────────────────────
                  // Groups with code 'default' or 'general' are treated as ungrouped.
                  const NON_GROUP_CODES = new Set(['default', 'general']);
                  const isUngroupedCol = (col) =>
                    !col.group_name ||
                    !col.group_code ||
                    NON_GROUP_CODES.has(col.group_code.toLowerCase());

                  // Build contiguous blocks: { type: 'group'|'column', cols, group_name, group_code }
                  const headerBlocks = [];
                  activeColumns.forEach((col) => {
                    if (isUngroupedCol(col)) {
                      headerBlocks.push({ type: 'column', cols: [col] });
                    } else {
                      const last = headerBlocks[headerBlocks.length - 1];
                      if (last && last.type === 'group' && last.group_code === col.group_code) {
                        last.cols.push(col);
                      } else {
                        headerBlocks.push({ type: 'group', cols: [col], group_name: col.group_name, group_code: col.group_code });
                      }
                    }
                  });


                  const hasGroups = headerBlocks.some((b) => b.type === 'group');
                  // Defaults: border = #f3f4f6 (same as border-gray-100), bg = #f9fafb (standard header bg)
                  const DEFAULT_BORDER = '#f3f4f6';
                  const DEFAULT_HEADER_BG = '#f9fafb';

                  const getGroupColors = (col) => ({
                    border: col.group_border_color || DEFAULT_BORDER,
                    headerBg: col.group_bg_color || DEFAULT_HEADER_BG,
                  });

                  // We need to keep a map of left/right border configurations for body cell groupings
                  const groupBodyMap = {};
                  headerBlocks.forEach((block) => {
                    if (block.type === 'group' && block.cols.length > 0) {
                      const { border } = getGroupColors(block.cols[0]);
                      block.cols.forEach((col, idx) => {
                        groupBodyMap[col.column_code] = {
                          borderLeft: idx === 0 ? `1px solid ${border}` : undefined,
                          borderRight: idx === block.cols.length - 1 ? `1px solid ${border}` : undefined,
                        };
                      });
                    }
                  });

                  // Expose map globally to let body rows/cells read contiguous grouping border classes
                  window.__gridGroupBodyMap = groupBodyMap;

                  const renderColHeader = (col, extraStyle = {}, extraClass = '', customRowSpan = 1) => {
                    const isSortable = Number(col.is_sortable) !== 0;
                    const isSorted = orderBy === col.column_code;
                    const isFiltered = activeFilterCodes.has(col.column_code);
                    const align = col.alignment?.toLowerCase();
                    const isActivePopover = activeHeaderFilterCol === col.column_code;

                    return (
                      <TableCell
                        key={col.column_code}
                        isHeader
                        data-col-header={col.column_code}
                        rowSpan={customRowSpan}
                        className={`${extraClass} cursor-pointer select-text hover:bg-gray-100/90 transition-colors ${isActivePopover ? 'bg-indigo-50/60 ring-1 ring-indigo-300 z-30 overflow-visible' : 'overflow-hidden'}`}
                        align={col.alignment}
                        style={{ ...extraStyle, position: 'relative' }}
                        onClick={(e) => handleColumnHeaderClick(e, col.column_code)}
                      >
                        <div
                          className={`flex items-center gap-1.5 w-full ${
                            align === 'center'
                              ? 'justify-center'
                              : align === 'right'
                                ? 'justify-end'
                                : 'justify-start'
                          }`}
                        >
                          <span
                            data-sort-trigger="true"
                            className={`inline-flex items-center gap-1 transition-colors ${
                              isSortable
                                ? 'cursor-pointer hover:text-indigo-600'
                                : 'cursor-default'
                            }`}
                            onClick={(e) => {
                              if (!isSortable) return;
                              if (window.getSelection()?.toString()) return;
                              e.stopPropagation();
                              onSort?.(col.column_code);
                            }}
                          >
                            {col.column_label}
                            {isSortable && <SortIcon column={col.column_code} orderBy={orderBy} sortOrder={sortOrder} />}
                          </span>

                          {/* Column Filter Icon Indicator / Trigger */}
                          <button
                            type="button"
                            data-filter-btn={col.column_code}
                            title={`Filter by ${col.column_label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleColumnHeaderClick(e, col.column_code);
                            }}
                            className={`ml-auto flex items-center justify-center p-0.5 rounded transition-all ${
                              isFiltered
                                ? 'text-indigo-700 bg-indigo-100 border border-indigo-300 shadow-xs'
                                : 'text-gray-400 hover:text-gray-700 hover:bg-gray-200/60'
                            }`}
                          >
                            <svg className="w-3 h-3" fill={isFiltered ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                            </svg>
                          </button>
                        </div>

                        {/* Drop Layer Popover directly anchored under this header cell */}
                        {isActivePopover && (
                          <ColumnFilterPopover
                            open={true}
                            column={col}
                            isFirstCol={activeColumns[0]?.column_code === col.column_code}
                            targetEl={activeHeaderFilterEl}
                            field={filterFields.find((f) => f.name === col.column_code)}
                            value={filterDraft[col.column_code] ?? filterValues[col.column_code]}
                            allValues={filterDraft}
                            allFields={filterFields}
                            align={col.alignment}
                            positionStyle={popoverPos}
                            onApply={handleColumnFilterApply}
                            onClear={handleColumnFilterClear}
                            onClose={() => {
                              setActiveHeaderFilterCol(null);
                              setActiveHeaderFilterEl(null);
                            }}
                          />
                        )}

                        {/* Resize handle — active ONLY when column selector is selected/open */}
                        {columnSelectorOpen && (
                          <div
                            data-resize-handle="true"
                            title="Drag to resize"
                            onMouseDown={(e) => handleResizeStart(e, col.column_code)}
                            onDoubleClick={() => handleResetColWidth(col.column_code)}
                            style={{
                              position: 'absolute',
                              top: 0,
                              right: 0,
                              width: '6px',
                              height: '100%',
                              cursor: 'col-resize',
                              userSelect: 'none',
                              zIndex: 10,
                            }}
                          />
                        )}
                      </TableCell>
                    );
                  };

                  return (
                    <>
                      <TableHeader>
                      {/* Row 1: column headers or column group spans */}
                      <TableRow>
                        {showCheckboxes && (
                          <TableCell isHeader rowSpan={hasGroups ? 2 : 1} className="w-10 align-top">
                            <input
                              type="checkbox"
                              checked={allSelected}
                              onChange={toggleSelectAll}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                            />
                          </TableCell>
                        )}
                        {headerBlocks.map((block, bi) => {
                          if (block.type === 'column') {
                            return renderColHeader(block.cols[0], {}, '', hasGroups ? 2 : 1);
                          }
                          const { border, headerBg } = getGroupColors(block.cols[0]);
                          return (
                            <TableCell
                              key={`grp-${block.group_code}-${bi}`}
                              isHeader
                              colSpan={block.cols.length}
                              style={{
                                backgroundColor: headerBg,
                                borderLeft: `1px solid ${border}`,
                                borderRight: `1px solid ${border}`,
                                borderTop: `1px solid ${border}`,
                                textAlign: 'center',
                                fontWeight: '700',
                                letterSpacing: '0.04em',
                              }}
                            >
                              {block.group_name}
                            </TableCell>
                          );
                        })}
                        {hasRowActions && <TableCell isHeader rowSpan={hasGroups ? 2 : 1} align="center">Actions</TableCell>}
                      </TableRow>
                      {/* Row 2: individual column headers inside groups */}
                      {hasGroups && (
                        <TableRow>
                          {headerBlocks.flatMap((block) => {
                            if (block.type !== 'group') return [];
                            const { border, headerBg } = getGroupColors(block.cols[0]);
                            return block.cols.map((col, idx) =>
                              renderColHeader(col, {
                                backgroundColor: headerBg,
                                borderLeft: idx === 0 ? `1px solid ${border}` : undefined,
                                borderRight: idx === block.cols.length - 1 ? `1px solid ${border}` : undefined,
                                borderBottom: `1px solid ${border}`,
                              })
                            );
                          })}
                        </TableRow>
                      )}
                    </TableHeader>
                    {/* Inject groupBodyMap into a data attribute for body use */}
                    {typeof window !== 'undefined' && (() => { window.__gridGroupBodyMap = groupBodyMap; return null; })()}
                  </>
                );
              })()}

              <TableBody>
                {rows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={colSpan} className="py-24 text-gray-400">No records found.</TableCell>
                  </TableRow>
                ) : (
                  (() => {
                    // ── Grouped rendering ──────────────────────────────────────
                    if (groupBy) {
                      const groups = [];
                      rows.forEach(row => {
                        const last = groups[groups.length - 1];
                        if (last && last.groupKey === row[groupBy]) {
                          last.rows.push(row);
                        } else {
                          groups.push({ groupKey: row[groupBy], rows: [row] });
                        }
                      });

                      return groups.map(group => {
                        const subGroupMap = new Map();
                        if (subGroupBy) {
                          group.rows.forEach(row => {
                            const key = row[subGroupBy];
                            if (!subGroupMap.has(key)) {
                              subGroupMap.set(key, []);
                            }
                            subGroupMap.get(key).push(row);
                          });
                        }

                        return group.rows.map((row, rowIdx) => {
                          const subGroupRows = subGroupBy ? (subGroupMap.get(row[subGroupBy]) || [row]) : [];
                          const isFirstSubRow = subGroupBy ? subGroupRows[0] === row : false;

                          return (
                            <TableRow
                              key={`${group.groupKey}-${rowIdx}`}
                              className={Number(row.is_archived) === 1 || Number(row.assessment_is_archived) === 1 ? "bg-red-50/80 hover:bg-red-100/80" : ""}
                            >
                              {showCheckboxes && rowIdx === 0 && (
                                <TableCell
                                  rowSpan={group.rows.length}
                                  className="align-top border-b border-gray-100"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.includes(row.id)}
                                    onChange={() => toggleSelectId(row.id)}
                                    className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                                  />
                                </TableCell>
                              )}
                              {activeColumns.map(col => {
                                const isSpanned = groupSpanColumns.includes(col.column_code);
                                if (isSpanned) {
                                  if (rowIdx !== 0) return null;
                                  return (
                                    <TableCell
                                      key={col.column_code}
                                      rowSpan={group.rows.length}
                                      className="align-top border-b border-gray-100"
                                      align={col.alignment}
                                    >
                                      {renderCell ? renderCell(col.column_code, row) : (row[col.column_code] ?? '—')}
                                    </TableCell>
                                  );
                                }

                                const isSubSpanned = subGroupSpanColumns.includes(col.column_code);
                                if (isSubSpanned && subGroupBy) {
                                  if (!isFirstSubRow) return null;
                                  return (
                                    <TableCell
                                      key={col.column_code}
                                      rowSpan={subGroupRows.length}
                                      className="align-top border-b border-gray-100"
                                      align={col.alignment}
                                    >
                                      {renderCell ? renderCell(col.column_code, row) : (row[col.column_code] ?? '—')}
                                    </TableCell>
                                  );
                                }

                                return (
                                  <TableCell key={col.column_code} align={col.alignment}>
                                    {renderCell ? renderCell(col.column_code, row) : (row[col.column_code] ?? '—')}
                                  </TableCell>
                                );
                              })}
                              {hasRowActions && rowIdx === 0 && (
                                <TableCell
                                  rowSpan={group.rows.length}
                                  className="align-top border-b border-gray-100"
                                  align="center"
                                >
                                  <RowActions
                                    editTo={showFormInLayer && FormComponent ? undefined : (getEditTo ? getEditTo(row) : undefined)}
                                    onEdit={showFormInLayer && FormComponent && getRecordId
                                      ? () => handleOpenEditLayer(getRecordId(row))
                                      : (onEditRow ? () => onEditRow(row) : undefined)}
                                    onDelete={onDeleteRow ? () => onDeleteRow(row) : undefined}
                                    showDelete={!!onDeleteRow}
                                    isEditDisabled={isEditDisabled ? isEditDisabled(row) : false}
                                    isDeleteDisabled={isDeleteDisabled ? isDeleteDisabled(row) : false}
                                    deleteDisabledTooltip={deleteDisabledTooltip || "Cannot delete"}
                                    variant={rowActionVariant}
                                  >
                                    {renderRowActions?.(row)}
                                  </RowActions>
                                </TableCell>
                              )}
                            </TableRow>
                          );
                        });
                      });
                    }

                    // ── Flat rendering (default) ───────────────────────────────
                    return rows.map((row) => (
                       <TableRow
                         key={row.id}
                         className={Number(row.is_archived) === 1 || Number(row.assessment_is_archived) === 1 ? "bg-red-50/80 hover:bg-red-100/80" : ""}
                       >
                        {showCheckboxes && (
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(row.id)}
                              onChange={() => toggleSelectId(row.id)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400"
                            />
                          </TableCell>
                        )}
                        {activeColumns.map((col) => {
                          const grpStyle = window.__gridGroupBodyMap?.[col.column_code];
                          return (
                            <TableCell key={col.column_code} align={col.alignment} style={grpStyle || {}}>
                              {renderCell ? renderCell(col.column_code, row) : (row[col.column_code] ?? "—")}
                            </TableCell>
                          );
                        })}
                        {hasRowActions && (
                          <TableCell align="center">
                            <RowActions
                              editTo={showFormInLayer && FormComponent ? undefined : (getEditTo ? getEditTo(row) : undefined)}
                              onEdit={showFormInLayer && FormComponent && getRecordId
                                ? () => handleOpenEditLayer(getRecordId(row))
                                : (onEditRow ? () => onEditRow(row) : undefined)}
                              onDelete={onDeleteRow ? () => onDeleteRow(row) : undefined}
                              showDelete={!!onDeleteRow}
                              isEditDisabled={isEditDisabled ? isEditDisabled(row) : false}
                              isDeleteDisabled={isDeleteDisabled ? isDeleteDisabled(row) : false}
                              deleteDisabledTooltip={deleteDisabledTooltip || "Cannot delete"}
                              variant={rowActionVariant}
                            >
                              {renderRowActions?.(row)}
                            </RowActions>
                          </TableCell>
                        )}
                      </TableRow>
                    ));
                  })()
                )}
                {rows.length > 0 && rows.length < 3 && (
                  <TableRow key="blank-row-spacer" className="hover:bg-transparent pointer-events-none">
                    <TableCell colSpan={colSpan} style={{ height: `${(3 - rows.length) * 80}px`, padding: 0, border: 'none' }} />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          );
        })()}
        </div>
      </div>
      {/* ── Delete Confirm Modal ─────────────────────────────────────────── */}
      <ConfirmModal
        show={showDeleteModal}
        title={deleteModalTitle}
        message={deleteModalMessage}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
        confirmLabel="Delete"
      />

      {/* ── Mass Action Modal (registry-driven) ──────────────────────────── */}
      {showMassAction && (
        <MassActionModal
          action={modalAction}
          selectedIds={modalSelectedIds}
          onClose={() => setModalAction(null)}
          onSuccess={(msg) => { setSelectedIds([]); onMassActionSuccess?.(msg); }}
        />
      )}

      {/* ── Slide-over Form Layer ────────────────────────────────────────── */}
      {FormComponent && showFormInLayer && (
        <Layer
          open={isLayerOpen}
          onClose={customCloseHandler || handleCloseLayer}
          title={
            layerMode === "create"
              ? `Add ${title === "Manage Questions" ? "Question" : title === "Manage Papers" ? "Paper" : title}`
              : `Edit ${title === "Manage Questions" ? "Question" : title === "Manage Papers" ? "Paper" : title}`
          }
          widthClass={layerWidthClass}
          minWidth={layerMinWidth}
          scrollable={false}
          actions={
            showAddInEditLayer && layerMode === "edit" ? (
              <button
                type="button"
                onClick={handleOpenCreateLayer}
                className="inline-flex items-center px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg transition-colors mr-1"
              >
                + Add
              </button>
            ) : null
          }
        >
          <FlashProvider>
            <LayerFlashAlert />
            <FormComponent
              key={activeRecordId || (duplicateRecordId ? `dup_${duplicateRecordId}` : "create")}
              isCreate={layerMode === "create" || !!duplicateRecordId}
              id={activeRecordId}
              duplicateFromId={duplicateRecordId}
              onClose={handleCloseLayer}
              onSuccess={handleFormSuccess}
              onIdChange={handleOpenEditLayer}
              registerCloseHandler={setCustomCloseHandler}
            />
          </FlashProvider>
        </Layer>
      )}
    </div>
  );
}
