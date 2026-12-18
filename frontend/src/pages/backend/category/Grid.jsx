import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";
import CategoryForm from "@/components/backend/category/Form";
import PageHeader from "@/components/backend/core/PageHeader";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import ConfirmModal from "@/components/backend/core/ConfirmModal";
import { Folder, Plus, Trash2, FolderPlus, Search } from "lucide-react";

/* ─── Reused helpers (same logic as HierarchicalMultiSelect) ─── */

function ChevronIcon({ expanded, onClick }) {
  return (
    <button
      type="button"
      onClick={e => { e.stopPropagation(); onClick(); }}
      className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-200/60 text-gray-500 shrink-0"
    >
      <svg
        className={`h-3.5 w-3.5 transform transition-transform duration-150 ${expanded ? "rotate-90" : ""}`}
        fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

function Spacer() {
  return <div className="w-5 h-5 shrink-0" />;
}

/* Exact copy from HierarchicalMultiSelect */
function parseCategoryPath(opt) {
  if (opt && opt.path_ids) {
    const segments = String(opt.path_ids).split('/');
    const labelParts = (opt.label || '').split(' / ');
    return {
      rootId: segments[0],
      l2Id: segments[1] || null,
      depth: segments.length,
      labelParts,
      displayName: labelParts[labelParts.length - 1] || opt.label || ''
    };
  }
  const labelParts = (opt ? opt.label || '' : '').split(' / ');
  return {
    rootId: labelParts[0] || (opt ? String(opt.value) : ''),
    l2Id: labelParts.length >= 2 ? labelParts[1] : null,
    depth: labelParts.length,
    labelParts,
    displayName: labelParts[labelParts.length - 1] || (opt ? opt.label : '') || ''
  };
}

/* Exact copy from HierarchicalMultiSelect */
function buildCategoryGroups(categoryOptions) {
  if (!Array.isArray(categoryOptions)) return [];
  const map = new Map();
  for (const cat of categoryOptions) {
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel = labelParts[0] ? labelParts[0].trim() : 'Uncategorized';
    const groupKey = rootLabel;
    if (!map.has(groupKey)) {
      map.set(groupKey, { groupKey, groupLabel: rootLabel, options: [] });
    }
    map.get(groupKey).options.push({ ...cat });
  }
  return Array.from(map.values());
}

/* Exact treeGroups logic from HierarchicalMultiSelect */
function buildTreeGroups(groups) {
  const sortedGroups = [...groups].sort((a, b) =>
    (a.groupLabel || a.groupKey || '').localeCompare(b.groupLabel || b.groupKey || '', undefined, { sensitivity: 'base' })
  );

  return sortedGroups.map(g => {
    const subGroupMap = new Map();
    const directOpts = [];

    const level2ParentIds = new Set();
    (g.options || []).forEach(opt => {
      const info = parseCategoryPath(opt);
      if (info.depth >= 3 && info.l2Id) level2ParentIds.add(info.l2Id);
    });

    (g.options || []).forEach(opt => {
      const info = parseCategoryPath(opt);
      if (info.depth <= 1) return;

      if (info.depth === 2) {
        const l2Id = info.l2Id || String(opt.value);
        const l2Label = info.displayName;
        if (level2ParentIds.has(l2Id)) {
          if (!subGroupMap.has(l2Id)) {
            subGroupMap.set(l2Id, { subKey: `${g.groupKey}||${l2Id}`, subValue: l2Id, subLabel: l2Label, options: [] });
          } else {
            subGroupMap.get(l2Id).subLabel = l2Label;
          }
        } else {
          directOpts.push({ ...opt, leafLabel: info.displayName });
        }
      } else if (info.depth >= 3) {
        const l2Id = info.l2Id;
        const l2Label = info.labelParts[1] || l2Id;
        if (!subGroupMap.has(l2Id)) {
          subGroupMap.set(l2Id, { subKey: `${g.groupKey}||${l2Id}`, subValue: l2Id, subLabel: l2Label, options: [] });
        }
        subGroupMap.get(l2Id).options.push({ ...opt, leafLabel: info.displayName });
      }
    });

    const subGroups = Array.from(subGroupMap.values());
    subGroups.sort((a, b) => (a.subLabel || '').localeCompare(b.subLabel || '', undefined, { sensitivity: 'base' }));
    subGroups.forEach(sg => {
      sg.options.sort((a, b) => (a.leafLabel || '').localeCompare(b.leafLabel || '', undefined, { sensitivity: 'base' }));
    });
    directOpts.sort((a, b) => (a.leafLabel || '').localeCompare(b.leafLabel || '', undefined, { sensitivity: 'base' }));

    return { ...g, subGroups, directOptions: directOpts };
  });
}

/* ─── Main Component ─── */

function CategoryTreeInner() {
  const { entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  // Category options (same format as Question form – value, label, path_ids)
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [defaultParentId, setDefaultParentId] = useState(null);

  const [search, setSearch] = useState("");
  const [collapsedMap, setCollapsedMap] = useState({});
  const defaultExpanded = true;

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  /* Fetch hierarchy options – same endpoint that feeds Question form */
  const fetchOptions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await callApi("/categories/options", { method: "GET" });
      // Response: { data: { parentCategories: [{ value, label, path_ids }], categoryTypes: [...] } }
      const rawOptions = res.data?.parentCategories || [];
      setOptions(rawOptions);
    } catch (err) {
      showFlash("error", err.message || "Failed to fetch categories.");
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  const q = search.trim().toLowerCase();
  const groups = useMemo(() => buildCategoryGroups(options), [options]);
  const treeGroups = useMemo(() => buildTreeGroups(groups), [groups]);

  const toggleCollapse = (key) => {
    setCollapsedMap(prev => ({
      ...prev,
      [key]: prev[key] === undefined ? !defaultExpanded : !prev[key]
    }));
  };

  const expandAll = (e) => {
    e.preventDefault();
    const m = {};
    treeGroups.forEach(g => {
      m[g.groupKey] = false;
      g.subGroups.forEach(sg => { m[sg.subKey] = false; });
    });
    setCollapsedMap(m);
  };

  const collapseAll = (e) => {
    e.preventDefault();
    const m = {};
    treeGroups.forEach(g => {
      m[g.groupKey] = true;
      g.subGroups.forEach(sg => { m[sg.subKey] = true; });
    });
    setCollapsedMap(m);
  };

  const selectCategory = (catId) => {
    setSelectedCategoryId(catId);
    setIsCreating(false);
  };

  const handleAddRoot = () => {
    setSelectedCategoryId(null);
    setDefaultParentId(null);
    setIsCreating(true);
  };

  const handleAddSubcategory = () => {
    if (!selectedCategoryId) return;
    setDefaultParentId(selectedCategoryId);
    setSelectedCategoryId(null);
    setIsCreating(true);
  };

  const handleDeleteClick = () => { if (selectedCategoryId) setShowDeleteModal(true); };

  const handleConfirmDelete = async () => {
    try {
      setDeleting(true);
      const encryptedId = encryptValue(String(selectedCategoryId));
      const res = await callApi(`/categories/${encryptedId}`, { method: "DELETE" });
      showFlash("success", res.message || "Category deleted successfully.");
      window.dispatchEvent(new CustomEvent('category-updated'));
      setSelectedCategoryId(null);
      setShowDeleteModal(false);
      fetchOptions();
    } catch (err) {
      showFlash("error", err.message || "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  };

  const handleFormClose = () => { setSelectedCategoryId(null); setIsCreating(false); setDefaultParentId(null); };
  const handleFormSuccess = () => {
    window.dispatchEvent(new CustomEvent('category-updated'));
    fetchOptions();
    setSelectedCategoryId(null);
    setIsCreating(false);
    setDefaultParentId(null);
  };
  const handleIdChange = () => {
    window.dispatchEvent(new CustomEvent('category-updated'));
    setIsCreating(false);
    fetchOptions();
  };

  if (loading && options.length === 0) {
    return <div className="flex h-screen items-center justify-center"><Spinner /></div>;
  }

  return (
    <div className="flex flex-col p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
      <PageHeader title={entityName || "Manage Categories"} />

      <div className="flex gap-4 items-start">

        {/* ── LEFT PANEL: Category Tree ── */}
        <div className="flex flex-col w-72 bg-white border border-gray-200 rounded-lg shadow-sm flex-shrink-0">

          {/* Header + action buttons */}
          <div className="p-3 border-b border-gray-100 flex flex-col gap-2 bg-gray-50/50">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Category Hierarchy</h3>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                {options.length} items
              </span>
            </div>
            <div className="flex gap-1.5">
              <Button variant="primary" size="sm" onClick={handleAddRoot}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] px-2 py-1.5">
                <Plus className="w-3.5 h-3.5" /> Root
              </Button>
              <Button variant="outline" size="sm" onClick={handleAddSubcategory}
                disabled={!selectedCategoryId}
                className="flex-1 flex items-center justify-center gap-1 text-[11px] px-2 py-1.5 disabled:opacity-50">
                <FolderPlus className="w-3.5 h-3.5" /> Sub
              </Button>
              <Button variant="danger" size="sm" onClick={handleDeleteClick}
                disabled={!selectedCategoryId}
                className="flex items-center justify-center p-1.5 disabled:opacity-50" title="Delete">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Toolbar: Expand/Collapse */}
          <div className="flex items-center justify-between border-b px-3 py-1.5 bg-gray-50/80 text-[11px]">
            <div className="flex items-center gap-2">
              <button onClick={expandAll} className="font-medium text-gray-600 hover:text-emerald-700 hover:underline">Expand All</button>
              <span className="text-gray-300">|</span>
              <button onClick={collapseAll} className="font-medium text-gray-600 hover:text-emerald-700 hover:underline">Collapse All</button>
            </div>
          </div>

          {/* Search */}
          <div className="border-b px-2 py-1.5">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="w-full rounded border border-gray-300 pl-8 pr-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Tree List — exact same structure as HierarchicalMultiSelect */}
          <ul className="max-h-[600px] overflow-y-auto py-1 text-sm divide-y divide-gray-100/60">
            {options.length === 0 ? (
              <li className="px-3 py-4 text-xs text-gray-400 text-center">No categories. Click "Root" to add one.</li>
            ) : (
              treeGroups.map(g => {
                const filteredAll = q ? g.options.filter(o => o.label.toLowerCase().includes(q)) : g.options;
                if (q && filteredAll.length === 0 && !g.groupLabel.toLowerCase().includes(q)) return null;

                const isL1Collapsed = collapsedMap[g.groupKey] !== undefined ? collapsedMap[g.groupKey] : !defaultExpanded;
                const isL1Expanded = q ? true : !isL1Collapsed;

                // Root option (depth <= 1) for this group – clicking selects it
                const rootOpt = g.options.find(o => parseCategoryPath(o).depth <= 1);
                const isL1Active = rootOpt && String(rootOpt.value) === String(selectedCategoryId);
                const isL1Inactive = rootOpt && (rootOpt.is_active === 0 || rootOpt.is_active === '0' || rootOpt.is_active === false);

                const l1Bg = isL1Active
                  ? "bg-emerald-100/90 border-l-4 border-emerald-600 text-emerald-950 font-bold"
                  : isL1Inactive
                  ? "bg-red-50/60 hover:bg-red-50 text-red-600 font-bold"
                  : "bg-gray-50/90 hover:bg-gray-100/80 text-gray-800 font-bold";

                return (
                  <li key={g.groupKey} className="py-1">
                    {/* Level 1 header */}
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer select-none rounded transition-colors ${l1Bg}`}
                      onClick={() => {
                        toggleCollapse(g.groupKey);
                        if (rootOpt) selectCategory(rootOpt.value);
                      }}
                    >
                      {(g.subGroups.length > 0 || g.directOptions.length > 0) ? (
                        <ChevronIcon expanded={isL1Expanded} onClick={() => toggleCollapse(g.groupKey)} />
                      ) : <Spacer />}

                      <Folder className={`w-4 h-4 shrink-0 ${isL1Active ? "text-emerald-600 fill-emerald-100" : isL1Inactive ? "text-red-400" : "text-emerald-500 fill-emerald-50"}`} />

                      <span className="text-xs font-bold flex-1 truncate">{g.groupLabel}</span>
                    </div>

                    {/* Expanded Level 2 + Level 3 */}
                    {isL1Expanded && (
                      <div className="py-0.5 space-y-0.5">

                        {/* Sub-groups (Level 2 parents) */}
                        {g.subGroups.map(sg => {
                          const filteredL2 = q ? sg.options.filter(o => o.label.toLowerCase().includes(q)) : sg.options;
                          if (q && filteredL2.length === 0 && !sg.subLabel.toLowerCase().includes(q)) return null;

                          const isL2Collapsed = collapsedMap[sg.subKey] !== undefined ? collapsedMap[sg.subKey] : !defaultExpanded;
                          const isL2Expanded = q ? true : !isL2Collapsed;

                          // Find the actual option that represents this Level 2 node
                          const sgOpt = (g.options || []).find(o => String(o.value) === String(sg.subValue)) ||
                            (g.options || []).find(o => {
                              const info = parseCategoryPath(o);
                              return info.depth === 2 && info.displayName.trim() === sg.subLabel.trim();
                            });
                          const isL2Active = sgOpt && String(sgOpt.value) === String(selectedCategoryId);
                          const isL2Inactive = sgOpt && (sgOpt.is_active === 0 || sgOpt.is_active === '0' || sgOpt.is_active === false);

                          const l2Bg = isL2Active
                            ? "bg-emerald-100/90 border-l-4 border-emerald-600 text-emerald-950 font-semibold"
                            : isL2Inactive
                            ? "hover:bg-red-50 text-red-600 font-medium"
                            : "hover:bg-gray-50 text-gray-800 font-medium";

                          return (
                            <div key={sg.subKey} className="ml-[26px]">
                              {/* Level 2 sub-header */}
                              <div
                                className={`flex items-center gap-1.5 py-1 pr-1.5 border-l border-emerald-200/80 pl-1.5 rounded cursor-pointer select-none transition-colors ${l2Bg}`}
                                onClick={() => {
                                  toggleCollapse(sg.subKey);
                                  if (sgOpt) selectCategory(sgOpt.value);
                                  else if (sg.subValue) selectCategory(sg.subValue);
                                }}
                              >
                                {sg.options.length > 0 ? (
                                  <ChevronIcon expanded={isL2Expanded} onClick={() => toggleCollapse(sg.subKey)} />
                                ) : <Spacer />}

                                <Folder className={`w-3.5 h-3.5 shrink-0 ${isL2Active ? "text-emerald-600" : isL2Inactive ? "text-red-400" : "text-gray-400"}`} />

                                <span className="text-xs font-medium flex-1 truncate">{sg.subLabel}</span>
                              </div>

                              {/* Level 3 leaf items */}
                              {isL2Expanded && sg.options.length > 0 && (
                                <div className="ml-[26px] border-l border-gray-200/60 pl-1.5 pt-0.5 space-y-0.5">
                                  {filteredL2.map(opt => {
                                    const isSelected = String(opt.value) === String(selectedCategoryId);
                                    const isInactive = opt.is_active === 0 || opt.is_active === '0' || opt.is_active === false;
                                    return (
                                      <div
                                        key={opt.value}
                                        onClick={() => selectCategory(opt.value)}
                                        className={`flex items-center gap-1.5 py-1 px-1.5 text-xs rounded cursor-pointer transition-colors ${
                                          isSelected
                                            ? "bg-emerald-100 text-emerald-950 font-semibold border-l-2 border-emerald-600"
                                            : isInactive
                                            ? "hover:bg-red-50 text-red-600"
                                            : "hover:bg-gray-50 text-gray-700"
                                        }`}
                                      >
                                        <Spacer />
                                        <span className="truncate flex-1">{opt.leafLabel || opt.label}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Direct Level 2 leaves (no children) */}
                        {g.directOptions.length > 0 && (
                          <div className="ml-[26px] border-l border-gray-200/60 pl-1.5 space-y-0.5">
                            {(q ? g.directOptions.filter(o => o.label.toLowerCase().includes(q)) : g.directOptions).map(opt => {
                              const isSelected = String(opt.value) === String(selectedCategoryId);
                              const isInactive = opt.is_active === 0 || opt.is_active === '0' || opt.is_active === false;
                              return (
                                <div
                                  key={opt.value}
                                  onClick={() => selectCategory(opt.value)}
                                  className={`flex items-center gap-1.5 py-1 px-1.5 text-xs rounded cursor-pointer transition-colors ${
                                    isSelected
                                      ? "bg-emerald-100 text-emerald-950 font-semibold border-l-2 border-emerald-600"
                                      : isInactive
                                      ? "hover:bg-red-50 text-red-600"
                                      : "hover:bg-gray-50 text-gray-700"
                                  }`}
                                >
                                  <Spacer />
                                  <span className="truncate flex-1">{opt.leafLabel || opt.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>

        {/* ── RIGHT PANEL: Form ── */}
        <div className="flex-grow flex flex-col bg-white border border-gray-200 rounded-lg shadow-sm min-h-[400px]">
          {selectedCategoryId || isCreating ? (
            <div className="flex flex-col flex-grow p-6 min-h-0">
              <CategoryForm
                id={selectedCategoryId ? encryptValue(String(selectedCategoryId)) : undefined}
                isCreate={isCreating}
                defaultParentId={defaultParentId}
                onClose={handleFormClose}
                onSuccess={handleFormSuccess}
                onIdChange={handleIdChange}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-grow p-8 text-center bg-gray-50/50">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-3 border border-emerald-200">
                <Folder className="w-7 h-7 fill-emerald-100" />
              </div>
              <h3 className="text-sm font-bold text-gray-800 mb-1">No Category Selected</h3>
              <p className="text-xs text-gray-500 max-w-xs mb-4">
                Click any category in the tree to edit it, or add a new one.
              </p>
              <Button variant="primary" size="sm" onClick={handleAddRoot} className="text-xs px-4 py-2">
                <Plus className="w-4 h-4 mr-1.5" /> Add Root Category
              </Button>
            </div>
          )}
        </div>

      </div>

      <ConfirmModal
        show={showDeleteModal}
        title="Delete Category"
        message="Are you sure you want to delete this category? Sub-categories will be moved to root. This action cannot be undone."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

function CategoryTreeLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CategoryTreeInner />;
}

export default function CategoryGrid() {
  return (
    <EntityConfigProvider entityCode="category">
      <CategoryTreeLoader />
    </EntityConfigProvider>
  );
}
