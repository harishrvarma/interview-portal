import { useState, useEffect } from "react";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import HierarchicalSingleSelect from "@/components/backend/core/form-elements/HierarchicalSingleSelect";

function buildCategoryGroups(categoryOptions) {
  if (!Array.isArray(categoryOptions)) return [];
  const map = new Map();
  for (const cat of categoryOptions) {
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel  = labelParts[0] ? labelParts[0].trim() : 'Uncategorized';
    const groupKey   = rootLabel;
    if (!map.has(groupKey)) {
      map.set(groupKey, { groupKey: groupKey, groupLabel: rootLabel, options: [] });
    }
    map.get(groupKey).options.push({ value: cat.value, label: cat.label, path_ids: cat.path_ids });
  }
  return Array.from(map.values());
}
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";
import Icon from "@/components/backend/core/Icon";
import { Plus, Trash2, Pencil, Check, GripVertical } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/backend/core/grid/Table";
import { useFlash } from "@/context/FlashContext";

export default function QuestionPolicyRuleTab({
  policySections = [],
  setPolicySections,
  categoryOptions = [],
  typeOptions = [],
  difficultyOptions = [],
  isCreate = false,
  isLayer = false,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false
}) {
  const { showFlash } = useFlash();
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [draggedRuleIndex, setDraggedRuleIndex] = useState(null);

  const getSectionLetter = (idx) => {
    let letter = "";
    let n = idx;
    while (n >= 0) {
      letter = String.fromCharCode((n % 26) + 65) + letter;
      n = Math.floor(n / 26) - 1;
    }
    return letter;
  };

  // Helper to get default marks for difficulty level
  const getDiffMarks = (diffId) => {
    if (!diffId) return 1;
    const d = difficultyOptions.find(opt => String(opt.value) === String(diffId));
    return d?.default_marks != null ? Number(d.default_marks) : 1;
  };

  // Default to 1 section if policySections is empty
  useEffect(() => {
    if (!policySections || policySections.length === 0) {
      setPolicySections([
        {
          section_id: null,
          name: "Section A",
          fixed_time: 2,
          max_allowed_minutes: "",
          instruction_text: "",
          position: 1.0,
          rules: []
        }
      ]);
      setActiveSectionIndex(0);
    }
  }, [policySections, setPolicySections]);

  const activeSection = policySections[activeSectionIndex] || policySections[0] || null;

  // Add Section
  const addSection = () => {
    // Check if any existing section has 0 rules
    const emptySecIdx = (policySections || []).findIndex(sec => !sec.rules || sec.rules.length === 0);
    if (emptySecIdx !== -1) {
      const emptySec = policySections[emptySecIdx];
      const secName = emptySec.name?.trim() || `Section ${getSectionLetter(emptySecIdx)}`;
      showFlash("warning", `Please add at least one rule to '${secName}' before adding a new section.`);
      setActiveSectionIndex(emptySecIdx);
      return;
    }

    const nextIdx = policySections.length;
    const letter = getSectionLetter(nextIdx);
    const newSec = {
      section_id: null,
      name: `Section ${letter}`,
      fixed_time: 2,
      max_allowed_minutes: "",
      instruction_text: "",
      position: (nextIdx + 1) * 1.0,
      rules: []
    };
    setPolicySections([...policySections, newSec]);
    setActiveSectionIndex(policySections.length);
  };

  // Remove Section
  const removeSection = (indexToRemove) => {
    if (policySections.length <= 1) {
      showFlash("warning", "At least one section is required.");
      return;
    }
    const updated = policySections.filter((_, idx) => idx !== indexToRemove);
    setPolicySections(updated);
    if (activeSectionIndex >= updated.length) {
      setActiveSectionIndex(Math.max(0, updated.length - 1));
    }
  };

  // Update Section Settings
  const updateActiveSectionField = (field, value) => {
    if (activeSectionIndex < 0 || activeSectionIndex >= policySections.length) return;
    const updated = [...policySections];
    updated[activeSectionIndex] = {
      ...updated[activeSectionIndex],
      [field]: value
    };
    setPolicySections(updated);
  };

  const getRuleKey = (catId, typeId, diffId) => {
    return `${catId || ''}_${typeId || ''}_${diffId || ''}`;
  };

  // Add Rule to Active Section
  const addRuleToActiveSection = () => {
    if (!activeSection) return;
    const currentRules = activeSection.rules || [];

    let defaultCat = categoryOptions.length > 0 ? categoryOptions[0].value : "";
    let defaultType = typeOptions.length > 0 ? typeOptions[0].value : "";
    let defaultDiff = difficultyOptions.length > 0 ? difficultyOptions[0].value : "";

    const existingKeys = new Set(
      currentRules.map(r => getRuleKey(r.category_id, r.question_type_id, r.difficulty_status_id))
    );

    let foundCat = defaultCat;
    let foundType = defaultType;
    let foundDiff = defaultDiff;
    let foundUnique = false;

    for (const c of categoryOptions) {
      for (const t of typeOptions) {
        for (const d of difficultyOptions) {
          const k = getRuleKey(c.value, t.value, d.value);
          if (!existingKeys.has(k)) {
            foundCat = c.value;
            foundType = t.value;
            foundDiff = d.value;
            foundUnique = true;
            break;
          }
        }
        if (foundUnique) break;
      }
      if (foundUnique) break;
    }

    if (!foundUnique && currentRules.length > 0) {
      const candidateKey = getRuleKey(defaultCat, defaultType, defaultDiff);
      if (existingKeys.has(candidateKey)) {
        showFlash("warning", "A rule with this Category, Question Type, and Difficulty Status already exists in this section.");
      }
    }

    const newRule = {
      rule_id: null,
      category_id: foundCat,
      question_type_id: foundType,
      difficulty_status_id: foundDiff,
      question_count: 1,
      position: (currentRules.length + 1) * 1.0
    };

    const updated = [...policySections];
    updated[activeSectionIndex] = {
      ...updated[activeSectionIndex],
      rules: [...currentRules, newRule]
    };
    setPolicySections(updated);
  };

  // Update Rule Field in Active Section
  const updateRuleField = (ruleIdx, field, value) => {
    if (!activeSection) return;
    const currentRules = [...(activeSection.rules || [])];
    const targetRule = { ...currentRules[ruleIdx], [field]: value };

    const newKey = getRuleKey(targetRule.category_id, targetRule.question_type_id, targetRule.difficulty_status_id);
    const isDuplicate = currentRules.some((r, idx) => idx !== ruleIdx && getRuleKey(r.category_id, r.question_type_id, r.difficulty_status_id) === newKey);

    if (isDuplicate && (field === "category_id" || field === "question_type_id" || field === "difficulty_status_id")) {
      showFlash("warning", "A rule with this Category, Question Type, and Difficulty Status combination already exists in this section.");
    }

    currentRules[ruleIdx] = targetRule;
    const updated = [...policySections];
    updated[activeSectionIndex] = {
      ...updated[activeSectionIndex],
      rules: currentRules
    };
    setPolicySections(updated);
  };

  // Save single rule row directly to database without closing layer
  const saveRuleRow = (ruleIdx) => {
    const r = activeSection?.rules?.[ruleIdx];
    if (!r) return;
    if (!r.category_id) {
      showFlash("error", "Category is required for rule.");
      return;
    }
    if (!r.question_type_id) {
      showFlash("error", "Question Type is required for rule.");
      return;
    }

    const currentRules = activeSection.rules || [];
    const targetKey = getRuleKey(r.category_id, r.question_type_id, r.difficulty_status_id);
    const isDuplicate = currentRules.some((other, idx) => idx !== ruleIdx && getRuleKey(other.category_id, other.question_type_id, other.difficulty_status_id) === targetKey);

    if (isDuplicate) {
      showFlash("error", "Duplicate rule combination (Category, Question Type, Difficulty Status) in this section. Please select a unique combination.");
      return;
    }

    if (onSaveAndContinue) {
      onSaveAndContinue();
    } else if (onSave) {
      onSave();
    } else {
      showFlash("success", `Rule row ${ruleIdx + 1} saved.`);
    }
  };

  // Delete Rule from Active Section
  const removeRuleFromActiveSection = (ruleIdx) => {
    if (!activeSection) return;
    const currentRules = activeSection.rules || [];

    if (currentRules.length <= 1) {
      showFlash("warning", "At least one rule is required per section.");
      return;
    }

    const updatedRules = currentRules
      .filter((_, idx) => idx !== ruleIdx)
      .map((r, idx) => ({ ...r, position: (idx + 1) * 1.0 }));

    const updated = [...policySections];
    updated[activeSectionIndex] = {
      ...updated[activeSectionIndex],
      rules: updatedRules
    };
    setPolicySections(updated);

    if (onSaveAndContinue) {
      onSaveAndContinue(updated);
    } else if (onSave) {
      onSave(updated);
    }
  };

  // Rule Drag and Drop Handlers
  const handleRuleDragStart = (e, rIdx) => {
    setDraggedRuleIndex(rIdx);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleRuleDragOver = (e, targetIdx) => {
    e.preventDefault();
    if (draggedRuleIndex === null || draggedRuleIndex === targetIdx) return;
    if (!activeSection) return;

    const currentRules = [...(activeSection.rules || [])];
    const dragItem = currentRules[draggedRuleIndex];
    currentRules.splice(draggedRuleIndex, 1);
    currentRules.splice(targetIdx, 0, dragItem);

    // Recompute positions properly
    const reorderedRules = currentRules.map((r, idx) => ({
      ...r,
      position: (idx + 1) * 1.0
    }));

    const updated = [...policySections];
    updated[activeSectionIndex] = {
      ...updated[activeSectionIndex],
      rules: reorderedRules
    };
    setPolicySections(updated);
    setDraggedRuleIndex(targetIdx);
  };

  const handleRuleDragEnd = () => {
    setDraggedRuleIndex(null);
  };

  const handleRuleDrop = (e) => {
    e.preventDefault();
    setDraggedRuleIndex(null);
  };

  // Active section metric calculations
  const activeSectionQCount = (activeSection?.rules || []).reduce((sum, r) => sum + (parseInt(r.question_count) || 0), 0);
  const activeSectionTotalMarks = (activeSection?.rules || []).reduce((sum, r) => {
    const count = parseInt(r.question_count) || 0;
    const marks = getDiffMarks(r.difficulty_status_id);
    return sum + (count * marks);
  }, 0);

  // Grand totals calculations across all sections
  const grandTotalRules = (policySections || []).reduce((secSum, sec) => secSum + (sec.rules || []).length, 0);
  const grandTotalQuestions = (policySections || []).reduce((secSum, sec) => {
    return secSum + (sec.rules || []).reduce((rSum, r) => rSum + (parseInt(r.question_count) || 0), 0);
  }, 0);
  const grandTotalMarks = (policySections || []).reduce((secSum, sec) => {
    return secSum + (sec.rules || []).reduce((rSum, r) => {
      const count = parseInt(r.question_count) || 0;
      const marks = getDiffMarks(r.difficulty_status_id);
      return rSum + (count * marks);
    }, 0);
  }, 0);

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0" : "space-y-6"}>
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          
          {/* Left Pane - Sections List (Same design as Papers Add/Edit) */}
          <div className="w-full lg:w-96 flex-shrink-0 border border-gray-200 rounded-xl bg-white p-4 space-y-4 flex flex-col h-[720px]">
            <div className="flex items-center justify-between flex-shrink-0 pb-2 border-b border-gray-150">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Sections</h3>
              <button
                type="button"
                onClick={addSection}
                className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1 shadow-sm"
              >
                <Icon icon={Plus} size={14} /> Add Section
              </button>
            </div>

            {/* Sections Summary Table with Total Row */}
            <div className="border border-slate-200 rounded-lg overflow-hidden flex-shrink-0 bg-white max-h-[300px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                    <TableCell align="left" className="py-2 px-2">Section Name</TableCell>
                    <TableCell align="center" className="py-2 px-1">Rules</TableCell>
                    <TableCell align="center" className="py-2 px-1">Q.Count</TableCell>
                    <TableCell align="center" className="py-2 px-1">Total Marks</TableCell>
                    <TableCell align="center" className="py-2 px-1">Actions</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(policySections || []).map((sec, idx) => {
                    const isActive = idx === activeSectionIndex;
                    const secQCount = (sec.rules || []).reduce((sum, r) => sum + (parseInt(r.question_count) || 0), 0);
                    const secMarks = (sec.rules || []).reduce((sum, r) => {
                      const count = parseInt(r.question_count) || 0;
                      const marks = getDiffMarks(r.difficulty_status_id);
                      return sum + (count * marks);
                    }, 0);

                    return (
                      <TableRow
                        key={idx}
                        onClick={() => setActiveSectionIndex(idx)}
                        className={`cursor-pointer transition-colors ${
                          isActive ? "bg-orange-50/70 border-l-4 border-orange-500" : "hover:bg-gray-50"
                        }`}
                      >
                        <TableCell align="left" className="py-2 px-2 text-xs font-semibold text-gray-800">
                          {sec.name || `Section ${getSectionLetter(idx)}`}
                        </TableCell>
                        <TableCell align="center" className="py-2 px-1 text-xs text-gray-600 font-medium">
                          {(sec.rules || []).length}
                        </TableCell>
                        <TableCell align="center" className="py-2 px-1 text-xs text-gray-900 font-bold">
                          {secQCount}
                        </TableCell>
                        <TableCell align="center" className="py-2 px-1 text-xs text-orange-600 font-bold">
                          {Math.round(secMarks)}
                        </TableCell>
                        <TableCell align="center" className="py-2 px-1">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSectionIndex(idx);
                              }}
                              className="p-1 text-orange-500 hover:text-orange-700 transition-colors"
                              title="Edit Section"
                            >
                              <Icon icon={Pencil} size={14} />
                            </button>
                            {policySections.length > 1 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeSection(idx);
                                }}
                                className="p-1 text-rose-500 hover:text-rose-700 transition-colors"
                                title="Delete Section"
                              >
                                <Icon icon={Trash2} size={14} />
                              </button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold text-xs text-slate-800 sticky bottom-0 z-10 shadow-[0_-1px_2px_rgba(0,0,0,0.05)]">
                  <TableRow className="hover:bg-slate-100">
                    <TableCell align="left" className="py-2 px-2 text-slate-900 font-bold whitespace-nowrap">
                      Total ({policySections.length})
                    </TableCell>
                    <TableCell align="center" className="py-2 px-1 text-slate-700 font-semibold whitespace-nowrap">
                      {grandTotalRules}
                    </TableCell>
                    <TableCell align="center" className="py-2 px-1 text-gray-900 font-bold whitespace-nowrap">
                      {grandTotalQuestions}
                    </TableCell>
                    <TableCell align="center" className="py-2 px-1 text-orange-600 font-bold whitespace-nowrap">
                      {Math.round(grandTotalMarks)}
                    </TableCell>
                    <TableCell align="center" className="py-2 px-1 text-slate-900 font-bold whitespace-nowrap">
                      —
                    </TableCell>
                  </TableRow>
                </tfoot>
              </Table>
            </div>

            {/* Active Section Settings */}
            {activeSection && (
              <div className="border-t border-gray-150 pt-3 space-y-3 flex-1 bg-white overflow-y-auto pr-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Section Settings ({activeSection.name})
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <Field label="Section Name" required>
                    <TextInput
                      value={activeSection.name || ""}
                      onChange={(e) => updateActiveSectionField("name", e.target.value)}
                      placeholder="e.g. Section A"
                    />
                  </Field>
                  <Field label="Fixed Time">
                    <SelectInput
                      name="fixed_time"
                      value={activeSection.fixed_time != null ? String(activeSection.fixed_time) : "2"}
                      onChange={(e) => updateActiveSectionField("fixed_time", Number(e.target.value))}
                      options={[
                        { value: "1", label: "Yes" },
                        { value: "2", label: "No" }
                      ]}
                      showAll={false}
                    />
                  </Field>
                </div>
                <Field label="Duration (Min)" required={Number(activeSection.fixed_time) === 1}>
                  <TextInput
                    type="number"
                    value={activeSection.max_allowed_minutes || ""}
                    onChange={(e) => updateActiveSectionField("max_allowed_minutes", e.target.value)}
                    placeholder="e.g. 30"
                  />
                </Field>
                <Field label="Instruction Text">
                  <TextareaInput
                    value={activeSection.instruction_text || ""}
                    onChange={(e) => updateActiveSectionField("instruction_text", e.target.value)}
                    placeholder="Specific instructions for this section..."
                    rows={2}
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Right Pane - Policy Rules Grid */}
          <div className="flex-grow min-w-0 border border-gray-200 rounded-xl bg-white p-4 flex flex-col h-[720px] w-full">
            {activeSection ? (
              <>
                {/* Header Bar */}
                <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4 flex-shrink-0">
                  <div>
                    <h3 className="text-base font-bold text-gray-800">
                      {activeSection.name}
                    </h3>
                    <div className="flex items-center gap-2.5 mt-1 text-xs font-semibold text-gray-600">
                      <span>Total Questions: <strong className="text-gray-900 font-bold">{activeSectionQCount}</strong></span>
                      <span className="text-gray-300">|</span>
                      <span>Total Marks: <strong className="text-orange-600 font-bold">{Math.round(activeSectionTotalMarks)}</strong></span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={addRuleToActiveSection}
                    className="px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Icon icon={Plus} size={15} /> Add Rule
                  </button>
                </div>

                {/* Rules Table / Grid with Drag & Drop */}
                <div className="flex-grow min-h-0 overflow-y-auto border border-gray-200 rounded-lg">
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200">
                      <TableRow className="text-[11px] font-bold text-gray-600">
                        <TableCell align="center" className="py-2.5 px-2 w-[40px]"></TableCell>
                        <TableCell align="left" className="py-2.5 px-3 min-w-[160px]">Category</TableCell>
                        <TableCell align="left" className="py-2.5 px-3 min-w-[150px]">Question Type</TableCell>
                        <TableCell align="left" className="py-2.5 px-3 min-w-[140px]">Difficulty Status</TableCell>
                        <TableCell align="center" className="py-2.5 px-3 w-[110px]">Question Count</TableCell>
                        <TableCell align="center" className="py-2.5 px-3 w-[110px]">Total Marks</TableCell>
                        <TableCell align="center" className="py-2.5 px-3 w-[100px]">Actions</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(activeSection.rules || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} align="center" className="py-12 text-gray-400 text-xs">
                            No rules added for this section yet. Click <span className="font-semibold text-orange-600">'+ Add Rule'</span> above to add a rule.
                          </TableCell>
                        </TableRow>
                      ) : (
                        (activeSection.rules || []).map((rule, rIdx) => {
                          const count = parseInt(rule.question_count) || 0;
                          const ruleMarks = count * getDiffMarks(rule.difficulty_status_id);
                          const isDragging = draggedRuleIndex === rIdx;

                          return (
                            <TableRow
                              key={rIdx}
                              draggable={true}
                              onDragStart={(e) => handleRuleDragStart(e, rIdx)}
                              onDragOver={(e) => handleRuleDragOver(e, rIdx)}
                              onDragEnd={handleRuleDragEnd}
                              onDrop={handleRuleDrop}
                              className={`transition-colors hover:bg-gray-50/80 ${
                                isDragging ? "bg-orange-50/80 border-2 border-dashed border-orange-400" : ""
                              }`}
                            >
                              {/* Drag Handle Icon */}
                              <TableCell align="center" className="py-2 px-1 align-middle">
                                <div className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 p-1 inline-flex items-center justify-center">
                                  <Icon icon={GripVertical} size={15} />
                                </div>
                              </TableCell>

                              {/* Category Dropdown */}
                              <TableCell align="left" className="py-2 px-2 align-middle min-w-[200px]">
                                  <HierarchicalSingleSelect
                                    name="category_id"
                                    value={rule.category_id || ""}
                                    onChange={(e) => updateRuleField(rIdx, "category_id", e.target.value)}
                                    options={categoryOptions}
                                    allLabel="Select Category..."
                                  />
                              </TableCell>

                              {/* Question Type Dropdown */}
                              <TableCell align="left" className="py-2 px-2 align-middle">
                                <SelectInput
                                  value={rule.question_type_id || ""}
                                  onChange={(e) => updateRuleField(rIdx, "question_type_id", e.target.value)}
                                  options={typeOptions}
                                  showAll={true}
                                  allLabel="Select Question Type..."
                                />
                              </TableCell>

                              {/* Difficulty Status Dropdown */}
                              <TableCell align="left" className="py-2 px-2 align-middle">
                                <SelectInput
                                  value={rule.difficulty_status_id || ""}
                                  onChange={(e) => updateRuleField(rIdx, "difficulty_status_id", e.target.value)}
                                  options={difficultyOptions}
                                  showAll={true}
                                  allLabel="Select Difficulty..."
                                />
                              </TableCell>

                              {/* Question Count Input */}
                              <TableCell align="center" className="py-2 px-2 align-middle">
                                <TextInput
                                  type="number"
                                  min={1}
                                  value={rule.question_count || 1}
                                  onChange={(e) => updateRuleField(rIdx, "question_count", Math.max(1, parseInt(e.target.value, 10) || 1))}
                                  className="text-center font-semibold text-gray-900"
                                />
                              </TableCell>

                              {/* Total Marks Column */}
                              <TableCell align="center" className="py-2 px-2 align-middle text-xs font-bold text-orange-600">
                                {Math.round(ruleMarks)}
                              </TableCell>

                              {/* Row Action Icons: Save & Delete */}
                              <TableCell align="center" className="py-2 px-2 align-middle">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => saveRuleRow(rIdx)}
                                    className="p-1.5 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
                                    title="Save Rule"
                                  >
                                    <Icon icon={Check} size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeRuleFromActiveSection(rIdx)}
                                    className="p-1.5 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 transition-colors"
                                    title="Delete Rule"
                                  >
                                    <Icon icon={Trash2} size={15} />
                                  </button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400 text-xs">
                Select or create a section to manage policy rules.
              </div>
            )}
          </div>

        </div>
      </div>

      {isLayer && (
        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={submitting}
          onSave={onSave}
          onSaveAndContinue={onSaveAndContinue}
          onCancel={onCancel}
          showSaveAndContinue={true}
          saveLabel="Save"
          saveDisabled={false}
        />
      )}
    </div>
  );
}
