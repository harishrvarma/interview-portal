import { useState, useEffect, useRef } from "react";
import { ArrowUpDown, Save, GripVertical, Edit2, Check, X, AlignLeft, AlignCenter, AlignRight, Pencil, Link2, Plus, RefreshCw, Trash2 } from "lucide-react";
import Layer from "@/components/backend/core/Layer";
import FormActions from "@/components/backend/core/FormActions";
import { callApi } from "@/lib/api";
import { useFlash } from "@/context/FlashContext";
import Button from "@/components/backend/core/Button";
import ColumnGroupForm from "@/components/backend/entity/columnGroup/Form";
import { encryptValue, decryptValue } from "@/utils/crypto";

export default function ColumnSelector({ open, columns = [], visibleColumns = [], pending = [], onPendingChange, onSubmit }) {
  const [checked, setChecked] = useState(pending.length ? pending : visibleColumns);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragItemActive, setDragItemActive] = useState(null);
  const [draggedGroupIndex, setDraggedGroupIndex] = useState(null);
  const [dragGroupActive, setDragGroupActive] = useState(null);
  const [editingCode, setEditingCode] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [saving, setSaving] = useState(false);
  const [editGroupId, setEditGroupId] = useState(null); // encrypted group id for inline edit
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);

  const [allGroups, setAllGroups] = useState([]);
  const [targetGroupId, setTargetGroupId] = useState(null);
  const [selectedCols, setSelectedCols] = useState(new Set());

  let flashContext = null;
  try {
    flashContext = useFlash();
  } catch (e) { }

  useEffect(() => { setChecked(visibleColumns); }, [visibleColumns]);

  useEffect(() => {
    if (reorderOpen) {
      const sorted = [...columns].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      setItems(sorted);
      setSelectedCols(new Set());
    }
  }, [reorderOpen, columns]);

  // Fetch all column groups for this entity on mount when reorder screen opens
  useEffect(() => {
    if (reorderOpen && columns.length > 0) {
      const entityId = columns[0]?.entity_id;
      if (entityId) {
        callApi(`/columns/options?eid=${entityId}`)
          .then(res => {
            if (res.success && res.data?.groupOptions) {
              setAllGroups(res.data.groupOptions);
              // default target selection to first group or null
              setTargetGroupId(null);
            }
          })
          .catch(err => console.error("Failed to fetch groups:", err));
      }
    }
  }, [reorderOpen, columns]);

  if (!open) return null;

  const groupMap = columns.reduce((acc, col) => {
    if (Number(col.is_enabled) !== 1) return acc;
    const key = col.group_name || "General";
    if (!acc[key]) acc[key] = { sort: col.group_position ?? 999, cols: [] };
    acc[key].cols.push(col);
    return acc;
  }, {});
  const sortedGroups = Object.entries(groupMap).sort((a, b) => {
    const valA = parseFloat(a[1].sort);
    const valB = parseFloat(b[1].sort);
    const posA = isNaN(valA) ? 999.00 : valA;
    const posB = isNaN(valB) ? 999.00 : valB;
    if (posA !== posB) return posA - posB;
    return a[0].localeCompare(b[0]);
  });

  const toggle = (code) => {
    const next = checked.includes(code)
      ? checked.filter((c) => c !== code)
      : [...checked, code];
    setChecked(next);
    onPendingChange(next);
  };

  // Group toggle only affects enabled columns
  const toggleGroup = (enabledCodes, allSelected) => {
    const next = allSelected
      ? checked.filter((c) => !enabledCodes.includes(c))
      : [...new Set([...checked, ...enabledCodes])];
    setChecked(next);
    onPendingChange(next);
  };

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newItems = [...items];
    const draggedItem = newItems[draggedIndex];
    newItems.splice(draggedIndex, 1);
    newItems.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setItems(newItems);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragItemActive(null);
  };

  const handleGroupDragStart = (e, index) => {
    setDraggedGroupIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleGroupDragOver = (e, index) => {
    e.preventDefault();
    if (draggedGroupIndex === null || draggedGroupIndex === index) return;

    const newGroups = [...allGroups];
    const draggedItem = newGroups[draggedGroupIndex];
    newGroups.splice(draggedGroupIndex, 1);
    newGroups.splice(index, 0, draggedItem);

    setDraggedGroupIndex(index);
    setAllGroups(newGroups);
  };

  const handleGroupDragEnd = () => {
    setDraggedGroupIndex(null);
    setDragGroupActive(null);
  };

  // Inline edit handlers
  const handleSaveName = (code, newName) => {
    if (!newName.trim()) return;
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, column_label: newName } : item));
    setEditingCode(null);
  };

  const handleCancelEdit = () => {
    setEditingCode(null);
  };

  const handleAlignmentChange = (code, alignVal) => {
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, alignment: alignVal } : item));
  };

  const handleDefaultCheckedChange = (code, checkedVal) => {
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, is_default_checked: checkedVal ? 1 : 0 } : item));
  };

  const handleEnabledChange = (code, enabledVal) => {
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, is_enabled: enabledVal ? 1 : 0 } : item));
  };

  const handleSortableChange = (code, sortableVal) => {
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, is_sortable: sortableVal ? 1 : 0 } : item));
  };

  const handleFiltrableChange = (code, filtrableVal) => {
    setItems(prev => prev.map(item => item.column_code === code ? { ...item, is_filtrable: filtrableVal ? 1 : 0 } : item));
  };

  const toggleGroupDefault = (groupCols) => {
    const allChecked = groupCols.length > 0 && groupCols.every(col => col.is_default_checked === 1 || col.is_default_checked === true);
    const targetVal = allChecked ? 0 : 1;
    const codes = groupCols.map(c => c.column_code);
    setItems(prev => prev.map(item => codes.includes(item.column_code) ? { ...item, is_default_checked: targetVal } : item));
  };

  const toggleGroupEnabled = (groupCols) => {
    const allChecked = groupCols.length > 0 && groupCols.every(col => col.is_enabled === 1 || col.is_enabled === true);
    const targetVal = allChecked ? 0 : 1;
    const codes = groupCols.map(c => c.column_code);
    setItems(prev => prev.map(item => codes.includes(item.column_code) ? { ...item, is_enabled: targetVal } : item));
  };

  const toggleGroupSortable = (groupCols) => {
    const allChecked = groupCols.length > 0 && groupCols.every(col => col.is_sortable !== 0 && col.is_sortable !== false);
    const targetVal = allChecked ? 0 : 1;
    const codes = groupCols.map(c => c.column_code);
    setItems(prev => prev.map(item => codes.includes(item.column_code) ? { ...item, is_sortable: targetVal } : item));
  };

  const toggleGroupFiltrable = (groupCols) => {
    const allChecked = groupCols.length > 0 && groupCols.every(col => col.is_filtrable !== 0 && col.is_filtrable !== false);
    const targetVal = allChecked ? 0 : 1;
    const codes = groupCols.map(c => c.column_code);
    setItems(prev => prev.map(item => codes.includes(item.column_code) ? { ...item, is_filtrable: targetVal } : item));
  };

  const toggleSelectCol = (code) => {
    setSelectedCols(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const toggleSelectAllCols = () => {
    if (items.length > 0 && items.every(item => selectedCols.has(item.column_code))) {
      setSelectedCols(new Set());
    } else {
      setSelectedCols(new Set(items.map(item => item.column_code)));
    }
  };

  const getMappedCount = (groupId) => {
    return items.filter(item => {
      if (groupId === null || groupId === "") {
        return !item.group_id;
      }
      const decrypted = decryptValue(item.group_id);
      return String(decrypted) === String(groupId);
    }).length;
  };

  const saveItems = async (nextItems) => {
    const entityId = columns[0]?.entity_id;
    if (!entityId) {
      flashContext?.showFlash("error", "Entity ID not found.");
      return false;
    }

    try {
      setSaving(true);
      const positions = nextItems.map((item, idx) => ({
        column_code: item.column_code,
        position: idx + 1,
        name: item.column_label,
        alignment: item.alignment || 'Left',
        is_default_checked: (item.is_default_checked === true || item.is_default_checked === 1) ? 1 : 0,
        is_enabled: (item.is_enabled === true || item.is_enabled === 1) ? 1 : 0,
        is_sortable: (item.is_sortable === 0 || item.is_sortable === false) ? 0 : 1,
        is_filtrable: (item.is_filtrable === 0 || item.is_filtrable === false) ? 0 : 1,
        group_id: item.group_id || null,
      }));

      const res = await callApi("/columns/positions", {
        method: "PUT",
        body: {
          entity_id: entityId,
          positions,
        },
      });

      if (res.success) {
        return true;
      } else {
        flashContext?.showFlash("error", res.message || "Failed to update column configurations.");
        return false;
      }
    } catch (err) {
      flashContext?.showFlash("error", err.message || "An error occurred.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleMapColumns = async () => {
    if (selectedCols.size === 0) return;

    let gName = null;
    let gPosition = 999;
    if (targetGroupId) {
      const grp = allGroups.find(g => String(g.value) === String(targetGroupId));
      gName = grp?.label || null;
      const existing = items.find(item => {
        const decrypted = decryptValue(item.group_id);
        return String(decrypted) === String(targetGroupId);
      });
      gPosition = existing?.group_position ?? 999;
    }

    const encryptedTargetGroupId = targetGroupId ? encryptValue(String(targetGroupId)) : null;

    const nextItems = items.map(item => {
      if (selectedCols.has(item.column_code)) {
        return {
          ...item,
          group_id: encryptedTargetGroupId,
          group_name: gName,
          group_position: gPosition
        };
      }
      return item;
    });

    const success = await saveItems(nextItems);
    if (success) {
      setItems(nextItems);
      setSelectedCols(new Set());
      flashContext?.showFlash("success", `Columns mapped to "${gName || 'General'}" successfully.`);
    }
  };

  const saveGroupPositions = async () => {
    const positions = allGroups.map((g, idx) => ({
      group_id: g.value,
      position: idx + 1
    }));

    try {
      const res = await callApi("/column-groups/positions", {
        method: "PUT",
        body: { positions }
      });
      return res.success;
    } catch (err) {
      console.error("Failed to save group positions:", err);
      flashContext?.showFlash("error", err.message || "Failed to save group positions.");
      return false;
    }
  };

  const handleSave = async () => {
    const groupsSuccess = await saveGroupPositions();
    if (!groupsSuccess) return;

    const success = await saveItems(items);
    if (success) {
      flashContext?.showFlash("success", "Column configurations updated successfully. Reloading...");
      setReorderOpen(false);
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  };

  const refreshGroupsList = async () => {
    const entityId = columns[0]?.entity_id;
    if (!entityId) return;

    try {
      const groupsRes = await callApi(`/columns/options?eid=${entityId}`);
      if (groupsRes.success && groupsRes.data?.groupOptions) {
        const nextGroups = groupsRes.data.groupOptions;
        setAllGroups(nextGroups);

        setItems(prevItems => prevItems.map(item => {
          if (!item.group_id) return item;
          const decryptedId = decryptValue(item.group_id);
          const matchedGroup = nextGroups.find(g => String(g.value) === String(decryptedId));
          if (matchedGroup) {
            return { ...item, group_name: matchedGroup.label };
          }
          // If the group is no longer present in options, it was deleted, so reset to General
          return { ...item, group_id: null, group_name: null };
        }));
      }
    } catch (err) {
      console.error("Failed to refresh groups:", err);
    }
  };

  const handleDeleteGroup = async () => {
    if (!targetGroupId) return;

    if (!window.confirm("Are you sure you want to delete this column group?")) {
      return;
    }

    try {
      const encryptedGroupId = encryptValue(String(targetGroupId));
      const res = await callApi(`/column-groups/${encryptedGroupId}`, {
        method: "DELETE"
      });

      if (res.success) {
        flashContext?.showFlash("success", "Column group deleted successfully.");
        // reset selected group to General
        setTargetGroupId(null);
        // refresh groups list
        refreshGroupsList();
      }
    } catch (err) {
      console.error("Failed to delete column group:", err);
      flashContext?.showFlash("error", err.message || "Failed to delete column group.");
    }
  };

  const groupItemsMap = items.reduce((acc, col) => {
    const key = col.group_name || "General";
    if (!acc[key]) acc[key] = { sort: col.group_position ?? 999, cols: [] };
    acc[key].cols.push(col);
    return acc;
  }, {});
  const sortedGroupItems = Object.entries(groupItemsMap).sort((a, b) => {
    const valA = parseFloat(a[1].sort);
    const valB = parseFloat(b[1].sort);
    const posA = isNaN(valA) ? 999.00 : valA;
    const posB = isNaN(valB) ? 999.00 : valB;
    if (posA !== posB) return posA - posB;
    return a[0].localeCompare(b[0]);
  });

  return (
    <>
      <div className="mb-4 rounded-lg border border-gray-200 bg-white shadow-sm">
        {sortedGroups.map(([groupName, { cols }], idx) => {
          const enabledCodes = cols.filter((c) => c.is_enabled).map((c) => c.column_code);
          const checkedCount = enabledCodes.filter((c) => checked.includes(c)).length;
          const allSelected = enabledCodes.length > 0 && checkedCount === enabledCodes.length;
          const partial = checkedCount > 0 && !allSelected;

          return (
            <div
              key={groupName}
              className={`flex ${idx !== sortedGroups.length - 1 ? "border-b border-gray-100" : ""}`}
            >
              {/* Left — group */}
              <div className={`flex w-44 shrink-0 flex-col gap-2 border-r border-gray-100 bg-gray-50 px-4 py-4 ${idx === 0 ? "rounded-tl-lg" : ""} ${idx === sortedGroups.length - 1 ? "rounded-bl-lg" : ""}`}>
                <GroupCheckbox
                  label={groupName}
                  checked={allSelected}
                  indeterminate={partial}
                  onChange={() => toggleGroup(enabledCodes, allSelected)}
                />
              </div>

              {/* Right — columns grid */}
              <div
                className="flex-1 px-5 py-4"
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(234px, 1fr))", gap: "12px 24px" }}
              >
                {cols.map((col) => {
                  const disabled = !col.is_enabled;
                  return (
                    <label
                      key={col.column_code}
                      className={`flex items-center gap-2 text-sm ${disabled ? "cursor-not-allowed opacity-40 select-none" : "cursor-pointer text-gray-700"}`}
                    >
                      <input
                        type="checkbox"
                        checked={!disabled && checked.includes(col.column_code)}
                        onChange={() => !disabled && toggle(col.column_code)}
                        disabled={disabled}
                        className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-40"
                      />
                      {col.column_label}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 bg-gray-50/50 rounded-b-lg">
          <button
            type="button"
            onClick={() => setReorderOpen(true)}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white border border-indigo-200 hover:border-indigo-300 rounded px-3 py-1.5 shadow-sm transition-colors"
          >
            <ArrowUpDown className="h-3 w-3" />
            <span>Configure Columns</span>
          </button>
          {onSubmit && (
            <Button
              variant="primary"
              onClick={onSubmit}
              className="font-semibold shadow-sm"
            >
              Submit
            </Button>
          )}
        </div>
      </div>

      <Layer
        open={reorderOpen}
        onClose={() => setReorderOpen(false)}
        title="Reorder & Configure Columns"
        widthClass="max-w-7xl"
        scrollable={false}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleMapColumns}
              disabled={selectedCols.size === 0}
              variant="secondary"
              size="sm"
              className="flex items-center gap-1.5 font-semibold shadow-sm border-orange-200 text-orange-600 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Map</span>
            </Button>
          </div>
        }
      >
        <div className="flex-1 flex flex-col min-h-0 -mx-6 -mb-6 mt-1">
          <div className="flex-1 py-2 flex gap-6 px-6 min-h-0">
          {/* Left panel: Column Groups list */}
          <div className="w-1/4 min-w-[240px] max-w-[320px] flex-shrink-0 border-r border-gray-200 pr-4 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Column Groups</h4>
              <div className="flex items-center gap-1.5">
                {/* Refresh button */}
                <button
                  type="button"
                  onClick={refreshGroupsList}
                  className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors"
                  title="Refresh Groups List"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
              {/* General Option */}
              <button
                type="button"
                onClick={() => setTargetGroupId(null)}
                className={`w-full text-left p-3 rounded-lg border text-xs font-medium transition-all flex items-center justify-between ${
                  targetGroupId === null
                    ? "border-orange-300 bg-orange-50/60 text-orange-700 shadow-sm"
                    : "border-gray-200 bg-white hover:bg-gray-55 text-gray-700"
                }`}
              >
                <span className="truncate pr-1">General (Ungrouped)</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  targetGroupId === null ? "bg-orange-100 text-orange-800" : "bg-gray-100 text-gray-500"
                }`}>
                  {getMappedCount(null)}
                </span>
              </button>

              {/* Dynamic Group Options */}
              {allGroups.map((g, gIdx) => {
                const isSelected = String(targetGroupId) === String(g.value);
                return (
                  <div
                    key={g.value}
                    draggable={dragGroupActive === gIdx}
                    onDragStart={(e) => handleGroupDragStart(e, gIdx)}
                    onDragOver={(e) => handleGroupDragOver(e, gIdx)}
                    onDragEnd={handleGroupDragEnd}
                    className={`w-full rounded-lg border text-xs font-medium transition-all flex items-center justify-between group ${
                      isSelected
                        ? "border-orange-300 bg-orange-50/60 text-orange-700 shadow-sm"
                        : "border-gray-200 bg-white hover:bg-gray-55 text-gray-700"
                    } ${
                      draggedGroupIndex === gIdx ? "border-orange-500 bg-orange-50/20 opacity-60" : ""
                    }`}
                  >
                    {/* Drag Handle */}
                    <div
                      onMouseDown={() => setDragGroupActive(gIdx)}
                      onMouseUp={() => setDragGroupActive(null)}
                      className="cursor-grab active:cursor-grabbing p-2 ml-1 text-gray-400 hover:text-gray-600 rounded transition-colors shrink-0"
                    >
                      <GripVertical className="h-3.5 w-3.5 shrink-0" />
                    </div>

                    {/* Selectable Group Area */}
                    <button
                      type="button"
                      onClick={() => setTargetGroupId(g.value)}
                      className="flex-1 text-left p-3 pl-1 truncate flex items-center justify-between min-w-0"
                    >
                      <span className="truncate pr-1.5">{g.label}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isSelected ? "bg-orange-100 text-orange-800" : "bg-gray-100 text-gray-500"
                      }`}>
                        {getMappedCount(g.value)}
                      </span>
                    </button>

                    {/* Edit group button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditGroupId(encryptValue(String(g.value)));
                      }}
                      className="p-2 mr-1 rounded hover:bg-black/5 text-gray-400 hover:text-orange-655 transition-colors shrink-0"
                      title="Edit Group Details"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Action buttons at the bottom of left panel */}
            <div className="mt-3 pt-3 border-t border-gray-200 flex gap-2 shrink-0">
              {/* Add column group button */}
              <button
                type="button"
                onClick={() => setIsCreatingGroup(true)}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border border-orange-200 text-orange-600 hover:bg-orange-50 active:bg-orange-100 transition-colors shadow-sm"
                title="Add Column Group"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Group</span>
              </button>

              {/* Delete column group button */}
              <button
                type="button"
                onClick={handleDeleteGroup}
                disabled={targetGroupId === null}
                className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors shadow-sm ${
                  targetGroupId === null
                    ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                    : "border-red-200 text-red-600 hover:bg-red-50 active:bg-red-100"
                }`}
                title="Delete Selected Column Group"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Group</span>
              </button>
            </div>
          </div>

          {/* Right panel: Columns Grid */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1">
            <p className="mb-4 text-xs text-gray-500">
              Drag the handle (<GripVertical className="inline h-3.5 w-3.5 text-gray-400" />) to reorder columns. Edit names, set alignment, default selection, or enable status here.
            </p>

            {/* Table Header */}
            <div className="grid grid-cols-[auto_auto_1fr_auto_auto_auto_auto_auto] gap-4 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-100 mb-2">
              <div className="w-8 flex justify-center items-center">
                <input
                  type="checkbox"
                  checked={items.length > 0 && items.every(item => selectedCols.has(item.column_code))}
                  onChange={toggleSelectAllCols}
                  className="rounded border-gray-300 text-orange-500 focus:ring-orange-400 h-3.5 w-3.5 cursor-pointer"
                />
              </div>
              <div className="w-4"></div> {/* grip spacer */}
              <div>Column Label</div>
              <div className="text-center w-28">Alignment</div>
              <div className="text-center w-20">Default</div>
              <div className="text-center w-20">Enabled</div>
              <div className="text-center w-20">Sortable</div>
              <div className="text-center w-20">Filterable</div>
            </div>

            <div className="space-y-6 flex-1 min-h-0 pb-4">
              {sortedGroupItems.map(([groupName, { cols }]) => {
                const allDefaultSelected = cols.length > 0 && cols.every(col => col.is_default_checked === 1 || col.is_default_checked === true);
                const allEnabledSelected = cols.length > 0 && cols.every(col => col.is_enabled === 1 || col.is_enabled === true);
                const allSortableSelected = cols.length > 0 && cols.every(col => col.is_sortable !== 0 && col.is_sortable !== false);
                const allFiltrableSelected = cols.length > 0 && cols.every(col => col.is_filtrable !== 0 && col.is_filtrable !== false);

                return (
                  <div key={groupName} className="border border-gray-100 rounded-xl p-4 bg-gray-50/50 shadow-sm">
                    <div className="flex items-center justify-between mb-3 pb-1.5 border-b border-indigo-100/50">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700">{groupName}</h4>
                      <div className="flex items-center gap-6 text-xs text-gray-500 font-semibold pr-2">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allDefaultSelected}
                            onChange={() => toggleGroupDefault(cols)}
                            className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                          />
                          <span>All Default</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allEnabledSelected}
                            onChange={() => toggleGroupEnabled(cols)}
                            className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                          />
                          <span>All Enabled</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allSortableSelected}
                            onChange={() => toggleGroupSortable(cols)}
                            className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                          />
                          <span>All Sortable</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allFiltrableSelected}
                            onChange={() => toggleGroupFiltrable(cols)}
                            className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                          />
                          <span>All Filterable</span>
                        </label>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                    {cols.map((col) => {
                      const idx = items.findIndex(item => item.column_code === col.column_code);
                      if (idx === -1) return null;
                      const isChecked = selectedCols.has(col.column_code);
                      return (
                        <div
                          key={col.column_code}
                          draggable={dragItemActive === idx}
                          onDragStart={(e) => handleDragStart(e, idx)}
                          onDragOver={(e) => handleDragOver(e, idx)}
                          onDragEnd={handleDragEnd}
                          className={`grid grid-cols-[auto_auto_1fr_auto_auto_auto_auto_auto] items-center gap-4 p-3 border rounded bg-white select-none transition-all ${draggedIndex === idx
                              ? "border-orange-500 bg-orange-50/20 opacity-60"
                              : isChecked
                              ? "border-orange-300 bg-orange-50/10 hover:border-orange-400"
                              : "border-gray-200 hover:border-orange-300 hover:shadow-sm"
                            }`}
                        >
                          {/* 0. Column Selection Checkbox */}
                          <div className="flex justify-center w-8 shrink-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectCol(col.column_code)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                            />
                          </div>

                          {/* 1. Drag Handle */}
                          <div
                            onMouseDown={() => setDragItemActive(idx)}
                            onMouseUp={() => setDragItemActive(null)}
                            className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            <GripVertical className="h-4 w-4 shrink-0" />
                          </div>

                          {/* 2. Column Label & Code (Edit support) */}
                          <div className="min-w-0 pr-2">
                            {editingCode === col.column_code ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  className="px-2 py-1 text-sm border border-orange-300 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 w-full"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSaveName(col.column_code, editingName);
                                    if (e.key === "Escape") handleCancelEdit();
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveName(col.column_code, editingName)}
                                  className="p-1 text-green-600 hover:bg-green-50 rounded"
                                  title="Save Label"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded"
                                  title="Cancel"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 group">
                                <span className="text-sm font-medium text-gray-700 truncate">
                                  {col.column_label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCode(col.column_code);
                                    setEditingName(col.column_label);
                                  }}
                                  className="p-1 text-gray-400 hover:text-orange-600 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Edit Label"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                            <div className="text-xs text-gray-400 font-mono mt-0.5">{col.column_code}</div>
                          </div>

                          {/* 3. Alignment Selector */}
                          <div className="flex items-center border border-gray-200 rounded overflow-hidden w-28 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAlignmentChange(col.column_code, 'Left')}
                              className={`flex-1 p-1.5 flex justify-center transition-colors ${col.alignment === 'Left' ? 'bg-orange-50 text-orange-600' : 'text-gray-400 hover:bg-gray-55'
                                }`}
                              title="Align Left"
                            >
                              <AlignLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAlignmentChange(col.column_code, 'Center')}
                              className={`flex-1 p-1.5 flex justify-center border-x border-gray-100 transition-colors ${col.alignment === 'Center' ? 'bg-orange-50 text-orange-600' : 'text-gray-400 hover:bg-gray-55'
                                }`}
                              title="Align Center"
                            >
                              <AlignCenter className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAlignmentChange(col.column_code, 'Right')}
                              className={`flex-1 p-1.5 flex justify-center transition-colors ${col.alignment === 'Right' ? 'bg-orange-50 text-orange-600' : 'text-gray-400 hover:bg-gray-55'
                                }`}
                              title="Align Right"
                            >
                              <AlignRight className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* 4. Default Checked */}
                          <div className="flex justify-center w-20 shrink-0">
                            <input
                              type="checkbox"
                              checked={!!col.is_default_checked}
                              onChange={(e) => handleDefaultCheckedChange(col.column_code, e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                            />
                          </div>

                          {/* 5. Enabled */}
                          <div className="flex justify-center w-20 shrink-0">
                            <input
                              type="checkbox"
                              checked={!!col.is_enabled}
                              onChange={(e) => handleEnabledChange(col.column_code, e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                            />
                          </div>

                          {/* 6. Sortable */}
                          <div className="flex justify-center w-20 shrink-0">
                            <input
                              type="checkbox"
                              checked={(col.is_sortable === 0 || col.is_sortable === false) ? false : true}
                              onChange={(e) => handleSortableChange(col.column_code, e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                            />
                          </div>

                          {/* 7. Filterable */}
                          <div className="flex justify-center w-20 shrink-0">
                            <input
                              type="checkbox"
                              checked={(col.is_filtrable === 0 || col.is_filtrable === false) ? false : true}
                              onChange={(e) => handleFiltrableChange(col.column_code, e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-orange-500 focus:ring-orange-400 cursor-pointer"
                            />
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
          <FormActions
            onSave={handleSave}
            onCancel={() => setReorderOpen(false)}
            submitting={saving}
            showSaveAndContinue={false}
          />
        </div>
      </Layer>

      {/* Inline Column Group Create/Edit Layer */}
      <Layer
        open={isCreatingGroup || !!editGroupId}
        onClose={() => {
          setIsCreatingGroup(false);
          setEditGroupId(null);
        }}
        title={isCreatingGroup ? "Add Column Group" : "Edit Column Group"}
        widthClass="max-w-2xl"
      >
        {isCreatingGroup ? (
          <ColumnGroupForm
            isCreate={true}
            defaultEntityId={columns[0]?.entity_id ? decryptValue(columns[0].entity_id) : undefined}
            onClose={() => setIsCreatingGroup(false)}
            onSuccess={(saveMode) => {
              setIsCreatingGroup(false);
              refreshGroupsList();
            }}
          />
        ) : editGroupId ? (
          <ColumnGroupForm
            isCreate={false}
            id={editGroupId}
            onClose={() => setEditGroupId(null)}
            onSuccess={(saveMode) => {
              setEditGroupId(null);
              refreshGroupsList();
            }}
          />
        ) : null}
      </Layer>
    </>
  );
}

function GroupCheckbox({ label, checked, indeterminate, onChange }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
      />
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">{label}</span>
    </label>
  );
}
