import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { callApi } from "@/lib/api";
import { useFlash } from "@/context/FlashContext";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import SwitchToggle from "@/components/backend/core/form-elements/SwitchToggle";
import FormActions from "@/components/backend/core/FormActions";
import Spinner from "@/components/backend/core/Spinner";
import Pagination from "@/components/backend/core/grid/Pagination";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/backend/core/grid/Table";
import HierarchicalMultiSelect from "@/components/backend/core/form-elements/HierarchicalMultiSelect";
import { useMappedQuestionsSelection } from "@/hooks/backend/questionPaper/useMappedQuestionsSelection";
import Icon from "@/components/backend/core/Icon";
import { Trash2, Pencil } from "lucide-react";

function HeaderCheckbox({ checked, indeterminate, disabled, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      disabled={disabled}
      checked={checked}
      onChange={onChange}
      className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
    />
  );
}

function getDifficultyColor(difficultyStatus, difficultyLevel) {
  const code = (difficultyStatus?.code || difficultyStatus?.display_label || difficultyLevel || "").toString().toUpperCase();
  if (code.includes("EASY")) return "#16a34a"; // Green text
  if (code.includes("MEDIUM")) return "#ea580c"; // Orange text
  if (code.includes("HARD")) return "#dc2626"; // Red text
  if (difficultyStatus?.bgcolor && !["#ffffff", "#eceff1", "#e8f5e9", "#fff3e0", "#ffebee"].includes(difficultyStatus.bgcolor)) {
    return difficultyStatus.bgcolor;
  }
  return "#4b5563"; // Default gray text
}

export default function PaperQuestionsTab({
  paperSections = [],
  setPaperSections,
  isCreate,
  isLayer = false,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false,
  recordId = null,
  formData = {},
  preventQuestionUpdates = false
}) {
  const { showFlash } = useFlash();
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [rightSubTab, setRightSubTab] = useState("mapped"); // "mapped" or "search"
  const [draggedSectionIndex, setDraggedSectionIndex] = useState(null);

  const getCellBg = (idx) => {
    if (idx === draggedSectionIndex) return '#fef2f2'; // light red background
    if (idx === activeSectionIndex) return '#fef2f2'; // light red background
    return '#ffffff';
  };

  // Mapped questions selection state & actions hook
  const {
    selectedMappedQuestions,
    handleMappedCheckboxToggle,
    handleMappedSelectAll,
    removeSelectedMappedQuestions,
    clearSelection
  } = useMappedQuestionsSelection();

  // Reset selection when changing active section or tab
  useEffect(() => {
    clearSelection();
  }, [activeSectionIndex, rightSubTab, clearSelection]);

  // Portal Tooltip state for HTML Question Text anchored around mouse pointer
  const [hoveredQ, setHoveredQ] = useState(null);
  const tooltipTimeoutRef = useRef(null);

  const updateTooltipPosition = (clientX, clientY, htmlText) => {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    const topSpace = clientY;
    const bottomSpace = viewportHeight - clientY;
    
    // Prefer showing on TOP of the pointer if topSpace >= 160 or topSpace > bottomSpace
    const showBelow = topSpace < 160 && bottomSpace > topSpace;
    
    const tooltipWidth = 480;
    let x = Math.max(16, clientX - 20);
    if (x + tooltipWidth > viewportWidth - 20) {
      x = Math.max(16, viewportWidth - tooltipWidth - 20);
    }
    
    // Place tooltip immediately adjacent to mouse pointer (4px gap)
    const y = showBelow ? clientY + 4 : clientY - 4;
    
    setHoveredQ({
      html: htmlText,
      x,
      y,
      showBelow
    });
  };

  const handleQMouseEnter = (e, htmlText) => {
    if (!htmlText) return;
    if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
    updateTooltipPosition(e.clientX, e.clientY, htmlText);
  };

  const handleQMouseLeave = () => {
    tooltipTimeoutRef.current = setTimeout(() => {
      setHoveredQ(null);
    }, 300);
  };

  const handleTooltipMouseEnter = () => {
    if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
  };

  const handleTooltipMouseLeave = () => {
    setHoveredQ(null);
  };

  useEffect(() => {
    return () => {
      if (tooltipTimeoutRef.current) clearTimeout(tooltipTimeoutRef.current);
      setHoveredQ(null);
    };
  }, []);

  // Dropdown options for filters
  const [typeOptions, setTypeOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [difficultyOptions, setDifficultyOptions] = useState([]);

  // Question Search / Picker state
  const [questionsPool, setQuestionsPool] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [poolPage, setPoolPage] = useState(1);
  const [poolTotalPages, setPoolTotalPages] = useState(1);
  const [poolTotalRecords, setPoolTotalRecords] = useState(0);
  const [poolLimit, setPoolLimit] = useState(10);

  // Filter values for picker
  const [pickerFilters, setPickerFilters] = useState({
    question_code: "",
    question_text: "",
    question_type_id: "",
    category_id: [],
    difficulty_level: "",
    unmapped_only: true
  });

  // Selected checkboxes: map of question_id -> question details object
  const [selectedQuestions, setSelectedQuestions] = useState({});

  // Fetch picker dropdown options on mount
  useEffect(() => {
    callApi("/questions/options")
      .then(res => {
        if (res.data) {
          setTypeOptions(res.data.typeOptions || []);
          setCategoryOptions(res.data.categoryOptions || []);
          setDifficultyOptions(res.data.difficultyOptions || []);
        }
      })
      .catch(err => console.error("Error loading question filter options:", err));
  }, []);

  // Fetch Questions Pool with strict filter: is_selectable = 1 & is_active = 1 & is_archived = 0
  const fetchQuestionsPool = useCallback(async (pageNo = 1, customLimit = null, overrideFilters = null) => {
    try {
      setSearchLoading(true);
      const apiFilters = {
        is_selectable: 1,
        is_active: [1],
        is_archived: 0
      };

      const activeFilters = overrideFilters || pickerFilters;

      if (activeFilters.question_code) apiFilters.question_code = activeFilters.question_code;
      if (activeFilters.question_text) apiFilters.question_text = activeFilters.question_text;
      if (activeFilters.question_type_id) apiFilters.question_type_id = [parseInt(activeFilters.question_type_id)];
      if (Array.isArray(activeFilters.category_id) && activeFilters.category_id.length > 0) {
        apiFilters.category_id = activeFilters.category_id.map(id => parseInt(id, 10)).filter(Boolean);
      }
      if (activeFilters.difficulty_level) apiFilters.difficulty_level = [activeFilters.difficulty_level];

      if (activeFilters.unmapped_only) {
        const allMappedQuestionIds = paperSections.reduce((acc, sec) => {
          const qIds = (sec.questions || []).map(q => q.question_id);
          return [...acc, ...qIds];
        }, []);
        if (allMappedQuestionIds.length > 0) {
          apiFilters.exclude_ids = allMappedQuestionIds;
        }
      }

      const activeLimit = customLimit !== null ? customLimit : poolLimit;
      const res = await callApi(`/questions/list?page=${pageNo}&limit=${activeLimit}`, {
        method: "POST",
        body: apiFilters
      });

      if (res.data) {
        setQuestionsPool(res.data.grid_rows || []);
        setPoolPage(res.data.pagination?.current_page || 1);
        setPoolTotalPages(res.data.pagination?.total_pages || 1);
        setPoolTotalRecords(
          res.data.pagination?.total_items ??
          res.data.pagination?.total_records ??
          res.data.pagination?.total_rows ??
          0
        );
      }
    } catch (err) {
      console.error("Error fetching questions pool:", err);
    } finally {
      setSearchLoading(false);
    }
  }, [pickerFilters, poolLimit, paperSections]);

  const handleLimitChange = (newLimit) => {
    setPoolLimit(newLimit);
    fetchQuestionsPool(1, newLimit);
  };

  // Trigger search when sub-tab switches or any filter changes
  useEffect(() => {
    if (rightSubTab === "search") {
      fetchQuestionsPool(1);
    }
  }, [
    rightSubTab,
    pickerFilters.question_text,
    pickerFilters.question_type_id,
    JSON.stringify(pickerFilters.category_id),
    pickerFilters.difficulty_level,
    pickerFilters.unmapped_only,
    fetchQuestionsPool
  ]);

  // Section CRUD Handlers
  const addSection = () => {
    const newSec = {
      paper_section_id: null,
      name: `Section ${String.fromCharCode(65 + paperSections.length)}`,
      instruction_text: "",
      max_allowed_minutes: "",
      fixed_time: 2,
      position: paperSections.length + 1.0,
      questions: []
    };
    const updated = [...paperSections, newSec];
    setPaperSections(updated);
    setActiveSectionIndex(updated.length - 1);
    setRightSubTab("mapped");
  };

  const removeSection = (indexToRemove) => {
    if (paperSections.length <= 1) return; // Keep at least one section
    const updated = paperSections.filter((_, idx) => idx !== indexToRemove);
    setPaperSections(updated);
    setActiveSectionIndex(Math.max(0, indexToRemove - 1));
  };

  const updateActiveSectionField = (field, value) => {
    const updated = [...paperSections];
    if (updated[activeSectionIndex]) {
      if (field === "max_allowed_minutes") {
        const parsed = parseInt(value, 10);
        updated[activeSectionIndex][field] = isNaN(parsed) ? "" : parsed;
      } else {
        updated[activeSectionIndex][field] = value;
      }
      setPaperSections(updated);
    }
  };

  // Drag and drop handlers for paper sections
  const handleSectionDragStart = (e, index) => {
    e.dataTransfer.setData("text/plain", index);
    setDraggedSectionIndex(index);
  };

  const handleSectionDragEnd = () => {
    setDraggedSectionIndex(null);
  };

  const handleSectionDragOver = (e) => {
    e.preventDefault();
  };

  const handleSectionDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndexStr = e.dataTransfer.getData("text/plain");
    if (!dragIndexStr && dragIndexStr !== "0") return;
    const dragIndex = parseInt(dragIndexStr, 10);
    if (isNaN(dragIndex) || dragIndex === dropIndex) return;

    const updated = [...paperSections];
    const [draggedItem] = updated.splice(dragIndex, 1);
    updated.splice(dropIndex, 0, draggedItem);

    // Recalculate positions
    const reordered = updated.map((sec, idx) => ({
      ...sec,
      position: idx + 1.0
    }));

    setPaperSections(reordered);

    if (activeSectionIndex === dragIndex) {
      setActiveSectionIndex(dropIndex);
    } else if (activeSectionIndex > dragIndex && activeSectionIndex <= dropIndex) {
      setActiveSectionIndex(activeSectionIndex - 1);
    } else if (activeSectionIndex < dragIndex && activeSectionIndex >= dropIndex) {
      setActiveSectionIndex(activeSectionIndex + 1);
    }
  };

  // Helper to remove HTML tags and return clean text
  const getCleanSnippet = (htmlString) => {
    if (!htmlString) return "";
    const clean = htmlString.replace(/<[^>]*>/g, "").trim();
    return clean.length > 70 ? clean.substring(0, 70) + "..." : clean;
  };

  // Question Picker selection handlers
  const handleCheckboxToggle = (questionObj) => {
    const qId = questionObj.question_id;
    setSelectedQuestions(prev => {
      const next = { ...prev };
      if (next[qId]) {
        delete next[qId];
      } else {
        next[qId] = questionObj;
      }
      return next;
    });
  };

  const handleSelectAll = (isChecked) => {
    if (isChecked) {
      const next = { ...selectedQuestions };
      questionsPool.forEach(q => {
        const isAlreadyMapped = paperSections.some(sec =>
          (sec.questions || []).some(mq => mq.question_id === q.question_id)
        );
        if (!isAlreadyMapped) {
          next[q.question_id] = q;
        }
      });
      setSelectedQuestions(next);
    } else {
      const poolIds = questionsPool.map(q => q.question_id);
      setSelectedQuestions(prev => {
        const next = { ...prev };
        poolIds.forEach(id => delete next[id]);
        return next;
      });
    }
  };

  const addSelectedQuestionsToSection = () => {
    const questionsToAdd = Object.values(selectedQuestions);
    if (questionsToAdd.length === 0) return;

    const updated = [...paperSections];
    const currentSec = updated[activeSectionIndex];
    if (!currentSec) return;

    const existingQuestions = currentSec.questions || [];
    const existingIds = new Set(existingQuestions.map(q => q.question_id));

    const newEntries = questionsToAdd
      .filter(q => !existingIds.has(q.question_id))
      .map((q, idx) => {
        const catName = q.category_name || (q.categoryMaps && q.categoryMaps.length > 0 ? q.categoryMaps.map(cm => cm.category?.category_name).filter(Boolean).join(", ") : null) || "—";
        return {
          question_id: q.question_id,
          question_text: q.question_text,
          category_name: catName,
          categoryMaps: q.categoryMaps || null,
          difficulty_level: q.difficultyStatus?.display_label || q.difficulty_level || "Medium",
          difficultyStatus: q.difficultyStatus || null,
          is_required: 1,
          assigned_marks: q.assigned_marks ?? q.difficultyStatus?.default_marks ?? 1.0,
          is_archived: q.is_archived ?? 0,
          position: existingQuestions.length + idx + 1.0
        };
      });

    currentSec.questions = [...existingQuestions, ...newEntries];
    setPaperSections(updated);

    setSelectedQuestions({});
    setRightSubTab("mapped");
    showFlash("success", `Added ${newEntries.length} questions to ${currentSec.name}`);
  };

  const removeQuestionFromSection = (questionId) => {
    const updated = [...paperSections];
    const currentSec = updated[activeSectionIndex];
    if (!currentSec) return;

    currentSec.questions = (currentSec.questions || []).filter(q => q.question_id !== questionId);
    setPaperSections(updated);
  };

  const updateQuestionField = (questionId, field, val) => {
    const updated = [...paperSections];
    const currentSec = updated[activeSectionIndex];
    if (!currentSec) return;

    currentSec.questions = (currentSec.questions || []).map(q => {
      if (q.question_id === questionId) {
        return { ...q, [field]: val };
      }
      return q;
    });
    setPaperSections(updated);
  };

  const activeSection = paperSections[activeSectionIndex] || {};

  // Checkbox helpers for Mapped Questions table
  const mappedQuestionsList = activeSection.questions || [];
  const selectableMappedQuestions = mappedQuestionsList.filter(q => q.has_answers !== 1);
  const selectedMappedCount = selectableMappedQuestions.filter(q => !!selectedMappedQuestions[q.question_id]).length;
  const allMappedChecked = selectableMappedQuestions.length > 0 && selectedMappedCount === selectableMappedQuestions.length;
  const someMappedChecked = selectedMappedCount > 0 && selectedMappedCount < selectableMappedQuestions.length;

  // Checkbox helpers for Search Picker Questions table
  const selectablePool = questionsPool.filter(q => !paperSections.some(sec => (sec.questions || []).some(mq => mq.question_id === q.question_id)));
  const selectedPoolCount = selectablePool.filter(q => !!selectedQuestions[q.question_id]).length;
  const allPoolChecked = selectablePool.length > 0 && selectedPoolCount === selectablePool.length;
  const somePoolChecked = selectedPoolCount > 0 && selectedPoolCount < selectablePool.length;

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      {/* Fixed Portal Tooltip for Rich HTML Question Text (Anchored right by Mouse Pointer) */}
      {hoveredQ && createPortal(
        <div
          onMouseEnter={handleTooltipMouseEnter}
          onMouseLeave={handleTooltipMouseLeave}
          style={{
            position: "fixed",
            left: `${hoveredQ.x}px`,
            top: `${hoveredQ.y}px`,
            zIndex: 999999,
          }}
          className={`w-max max-w-lg max-h-72 overflow-y-auto bg-white text-gray-800 text-xs rounded-xl p-4 shadow-2xl border border-gray-200 leading-relaxed pointer-events-auto transition-all ${
            hoveredQ.showBelow ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <div
            className="prose prose-xs max-w-none text-xs text-gray-800 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_img]:max-h-32 [&_img]:inline-block"
            dangerouslySetInnerHTML={{ __html: hoveredQ.html }}
          />
        </div>,
        document.body
      )}

      <div className={isLayer ? "flex-1 flex flex-col min-h-0" : "flex flex-col space-y-4"}>
        {/* Split Container: Left = Sections List (Fixed 480px Width), Right = Questions Mapping / Picker */}
        <div className="flex-grow flex flex-col md:flex-row min-h-0 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
          
          {/* LEFT PANE: Paper Sections Manager - Fixed 150% Width (w-[480px]) */}
          <div className="w-full md:w-[480px] shrink-0 border-b md:border-b-0 md:border-r border-gray-200 bg-gray-50/50 p-4 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Paper Sections ({paperSections.length})
              </h3>
              <button
                type="button"
                onClick={addSection}
                className="px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-md shadow-sm transition-all flex items-center gap-1"
              >
                + Add Section
              </button>
            </div>

            {/* Sections Tabs List: Max height expanded to 290px (+25% extra height for ~5 sections) */}
            <div className="space-y-2 overflow-y-auto pr-1 flex-shrink-0 min-h-[140px] max-h-[290px] mb-4">
              {paperSections.map((sec, idx) => (
                <div
                  key={sec.paper_section_id || idx}
                  draggable
                  onDragStart={(e) => handleSectionDragStart(e, idx)}
                  onDragEnd={handleSectionDragEnd}
                  onDragOver={handleSectionDragOver}
                  onDrop={(e) => handleSectionDrop(e, idx)}
                  onClick={() => setActiveSectionIndex(idx)}
                  style={{ backgroundColor: getCellBg(idx) }}
                  className={`p-3 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                    idx === activeSectionIndex
                      ? "border-orange-500 ring-1 ring-orange-400 text-orange-950 font-bold shadow-sm"
                      : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-100/50 font-medium"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-gray-400 cursor-grab active:cursor-grabbing text-xs select-none">
                      ⋮⋮
                    </span>
                    <span className="truncate">{sec.name || `Section ${idx + 1}`}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-gray-500 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                      {(sec.questions || []).length} Qs
                    </span>
                    {paperSections.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSection(idx);
                        }}
                        className="text-gray-400 hover:text-red-600 p-0.5 rounded hover:bg-gray-200/50"
                        title="Remove Section"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Active Section Config Form */}
            {activeSection && (
              <div className="border-t border-gray-200 pt-4 space-y-4 overflow-y-auto flex-grow">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Section Settings ({activeSection.name})
                </h4>

                <Field label="Section Name" required>
                  <TextInput
                    value={activeSection.name || ""}
                    onChange={(e) => updateActiveSectionField("name", e.target.value)}
                    placeholder="e.g. Section A: Logical Reasoning"
                  />
                </Field>

                <Field label="Max Allowed Minutes (Sectional Time Limit)">
                  <TextInput
                    type="number"
                    value={activeSection.max_allowed_minutes !== undefined ? activeSection.max_allowed_minutes : ""}
                    onChange={(e) => updateActiveSectionField("max_allowed_minutes", e.target.value)}
                    placeholder="e.g. 30 (Leave blank for full paper time)"
                  />
                </Field>

                <Field label="Instruction Text">
                  <TextareaInput
                    value={activeSection.instruction_text || ""}
                    onChange={(e) => updateActiveSectionField("instruction_text", e.target.value)}
                    placeholder="Enter section specific instructions for candidates..."
                    rows={3}
                  />
                </Field>
              </div>
            )}
          </div>

          {/* RIGHT PANE: Questions Mapped vs Search Pool Picker (Fills remaining width) */}
          <div className="flex-grow min-w-0 p-4 flex flex-col min-h-0 bg-white">
            {activeSection ? (
              <>
                {/* Sub-tab Switcher Header */}
                <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRightSubTab("mapped")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        rightSubTab === "mapped"
                          ? "bg-gray-900 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      Mapped Questions ({(activeSection.questions || []).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightSubTab("search")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        rightSubTab === "search"
                          ? "bg-orange-600 text-white shadow-sm"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      + Search & Pick Questions
                    </button>
                  </div>

                  {rightSubTab === "mapped" && (
                    <button
                      type="button"
                      onClick={() => setRightSubTab("search")}
                      className="text-xs font-semibold text-orange-600 hover:underline flex items-center gap-1"
                    >
                      Search & Map Questions
                    </button>
                  )}
                </div>

                {/* Sub-tab 1: Mapped list in Active Section */}
                {rightSubTab === "mapped" && (
                  <div className="flex-grow flex flex-col min-h-0">
                    <div className="flex-grow overflow-y-auto min-h-0 pb-10 border border-gray-200/80 rounded-lg">
                      {(activeSection.questions || []).length === 0 ? (
                        <div className="text-center py-20 text-gray-400 text-sm">
                          <p>No questions mapped to this section yet.</p>
                          <button
                            type="button"
                            onClick={() => setRightSubTab("search")}
                            className="mt-3 text-xs font-semibold text-orange-600 hover:underline"
                          >
                            Search and pick questions →
                          </button>
                        </div>
                      ) : (
                        <Table className="min-w-full">
                          <TableHeader>
                            <TableRow>
                              <TableCell isHeader align="center" className="w-12">
                                <HeaderCheckbox
                                  disabled={preventQuestionUpdates || selectableMappedQuestions.length === 0}
                                  checked={allMappedChecked}
                                  indeterminate={someMappedChecked}
                                  onChange={(e) => handleMappedSelectAll(e.target.checked, activeSection)}
                                />
                              </TableCell>
                              <TableCell isHeader align="left">Question</TableCell>
                              <TableCell isHeader align="left" className="w-36">Category</TableCell>
                              <TableCell isHeader align="left" className="w-28">Difficulty</TableCell>
                              <TableCell isHeader align="center" className="w-28">Required</TableCell>
                              <TableCell isHeader align="center" className="w-28">Marks</TableCell>
                              <TableCell isHeader align="right" className="w-20">Action</TableCell>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {activeSection.questions.map((q, qIdx) => (
                              <TableRow
                                key={q.question_id}
                                className={Number(q.is_archived) === 1 ? "bg-red-50/80 hover:bg-red-100/80" : ""}
                              >
                                <TableCell align="center" className="w-12">
                                  <input
                                    type="checkbox"
                                    disabled={preventQuestionUpdates || q.has_answers === 1}
                                    checked={!preventQuestionUpdates && !!selectedMappedQuestions[q.question_id]}
                                    onChange={() => handleMappedCheckboxToggle(q.question_id)}
                                    className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                  />
                                </TableCell>
                                <TableCell align="left" className="max-w-0">
                                  <div className="flex items-center gap-2">
                                    <div
                                      onMouseEnter={(e) => handleQMouseEnter(e, q.question_text)}
                                      onMouseLeave={handleQMouseLeave}
                                      className="cursor-help block w-full truncate select-none text-slate-700 hover:text-orange-600 transition-colors text-sm"
                                    >
                                      {getCleanSnippet(q.question_text)}
                                    </div>
                                    {Number(q.is_archived) === 1 && (
                                      <span className="shrink-0 text-[9px] bg-red-200 text-red-800 px-1 py-0.5 rounded font-bold uppercase tracking-wider">
                                        Archived
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell align="left">
                                  {q.category_name || (q.categoryMaps && q.categoryMaps.length > 0 ? q.categoryMaps.map(cm => cm.category?.category_name).filter(Boolean).join(", ") : null) || "—"}
                                </TableCell>
                                <TableCell align="left">
                                  <span
                                    className="font-normal text-sm capitalize"
                                    style={{ color: getDifficultyColor(q.difficultyStatus, q.difficulty_level) }}
                                  >
                                    {q.difficultyStatus?.display_label || q.difficulty_level || "—"}
                                  </span>
                                </TableCell>
                                <TableCell align="center">
                                  <select
                                    disabled={preventQuestionUpdates}
                                    value={q.is_required !== undefined ? String(q.is_required) : "0"}
                                    onChange={(e) => updateQuestionField(q.question_id, "is_required", parseInt(e.target.value))}
                                    className="border border-gray-300 rounded px-2 py-1 bg-white text-sm font-normal text-slate-700 disabled:opacity-70"
                                  >
                                    <option value="1">Yes</option>
                                    <option value="0">No</option>
                                  </select>
                                </TableCell>
                                <TableCell align="center">
                                  <input
                                    disabled={preventQuestionUpdates}
                                    type="number"
                                    step="any"
                                    value={q.assigned_marks !== undefined ? q.assigned_marks : "0.00"}
                                    onChange={(e) => updateQuestionField(q.question_id, "assigned_marks", parseFloat(e.target.value) || 0.00)}
                                    className="w-20 border border-gray-300 rounded text-center py-1 text-sm text-slate-700 disabled:opacity-70"
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <div className="flex justify-end">
                                    <button
                                      type="button"
                                      disabled={preventQuestionUpdates || q.has_answers === 1}
                                      onClick={() => removeQuestionFromSection(q.question_id)}
                                      className={preventQuestionUpdates || q.has_answers === 1 ? "text-gray-300 cursor-not-allowed p-1.5" : "text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded transition-all"}
                                      title={preventQuestionUpdates ? "Cannot remove questions because paper has submissions/results." : q.has_answers === 1 ? "Cannot remove because candidates have already answered this question." : "Remove Question"}
                                    >
                                      <Icon icon={Trash2} size={16} />
                                    </button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </div>

                    {/* Mapped Questions Action Bar: Left-Aligned Button & Count */}
                    {!preventQuestionUpdates && (activeSection.questions || []).length > 0 && (
                      <div className="flex-shrink-0 border-t border-gray-200 pt-3 bg-white mt-2 pb-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => removeSelectedMappedQuestions(activeSection, activeSectionIndex, paperSections, setPaperSections, showFlash)}
                            disabled={Object.keys(selectedMappedQuestions).length === 0}
                            className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                          >
                            Remove From Section
                          </button>
                          <span className="text-xs text-gray-600 font-semibold">
                            {Object.keys(selectedMappedQuestions).length} mapped questions selected
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-tab 2: Search & picker */}
                {rightSubTab === "search" && (
                  <div className="flex-grow flex flex-col min-h-0">
                    {/* Picker Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 border border-gray-200 p-4 rounded-xl mb-4 flex-shrink-0">
                      <TextInput
                        value={pickerFilters.question_text}
                        onChange={(e) => setPickerFilters(prev => ({ ...prev, question_text: e.target.value }))}
                        placeholder="Search text..."
                      />
                      <SelectInput
                        value={pickerFilters.question_type_id}
                        onChange={(e) => setPickerFilters(prev => ({ ...prev, question_type_id: e.target.value }))}
                        options={typeOptions}
                        showAll={true}
                        allLabel="All Types"
                      />
                      <HierarchicalMultiSelect
                        name="category_id"
                        selected={Array.isArray(pickerFilters.category_id) ? pickerFilters.category_id : []}
                        onChange={(name, values) => setPickerFilters(prev => ({ ...prev, category_id: values }))}
                        options={categoryOptions}
                        placeholder="All Categories"
                      />
                      <SelectInput
                        value={pickerFilters.difficulty_level}
                        onChange={(e) => setPickerFilters(prev => ({ ...prev, difficulty_level: e.target.value }))}
                        options={difficultyOptions}
                        showAll={true}
                        allLabel="All Difficulty"
                      />
                      <div
                        onClick={() => setPickerFilters(prev => ({ ...prev, unmapped_only: !prev.unmapped_only }))}
                        className="flex items-center justify-between px-3 h-10 bg-white border border-gray-300 rounded-md select-none cursor-pointer hover:bg-gray-50/50 transition-all col-span-1"
                      >
                        <span className="text-xs font-semibold text-gray-600">Unmapped Only</span>
                        <div className="w-auto shrink-0 flex items-center pointer-events-none">
                          <SwitchToggle
                            name="unmapped_only"
                            checked={pickerFilters.unmapped_only}
                            onChange={() => { }}
                            size="sm"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2 col-span-1 sm:col-span-1 md:col-span-3 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const resetFilters = {
                              question_code: "",
                              question_text: "",
                              question_type_id: "",
                              category_id: [],
                              difficulty_level: "",
                              unmapped_only: pickerFilters.unmapped_only
                            };
                            setPickerFilters(resetFilters);
                            setSelectedQuestions({});
                            fetchQuestionsPool(1, null, resetFilters);
                          }}
                          className="px-4 py-2 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-md text-xs font-semibold transition-all"
                        >
                          Reset
                        </button>
                      </div>
                    </div>

                    {/* Picker Grid / Table */}
                    <div className="flex-1 overflow-y-auto min-h-0 relative pb-32 border border-gray-200/80 rounded-lg">
                      {searchLoading ? (
                        <div className="flex justify-center items-center py-20">
                          <Spinner />
                        </div>
                      ) : questionsPool.length === 0 ? (
                        <div className="text-center py-16 text-gray-400 text-xs">
                          No approved & verified questions found matching criteria.
                        </div>
                      ) : (
                        <Table className="min-w-full">
                          <TableHeader>
                            <TableRow>
                              <TableCell isHeader align="center" className="w-12">
                                <HeaderCheckbox
                                  disabled={selectablePool.length === 0}
                                  checked={allPoolChecked}
                                  indeterminate={somePoolChecked}
                                  onChange={(e) => handleSelectAll(e.target.checked)}
                                />
                              </TableCell>
                              <TableCell isHeader align="left">Question</TableCell>
                              <TableCell isHeader align="left" className="w-36">Category</TableCell>
                              <TableCell isHeader align="left" className="w-28">Type</TableCell>
                              <TableCell isHeader align="left" className="w-28">Difficulty</TableCell>
                              <TableCell isHeader align="center" className="w-28">Marks</TableCell>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {questionsPool.map(q => {
                              const isAlreadyMapped = paperSections.some(sec =>
                                (sec.questions || []).some(mq => mq.question_id === q.question_id)
                              );
                              return (
                                <TableRow
                                  key={q.question_id}
                                  className={isAlreadyMapped ? "bg-orange-50/10 text-gray-400" : ""}
                                >
                                  <TableCell align="center" className="w-12">
                                    <input
                                      type="checkbox"
                                      disabled={isAlreadyMapped}
                                      checked={!!selectedQuestions[q.question_id]}
                                      onChange={() => handleCheckboxToggle(q)}
                                      className="h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                  </TableCell>
                                  <TableCell align="left" className="max-w-0">
                                    <div className="flex items-center gap-2">
                                      <div
                                        onMouseEnter={(e) => handleQMouseEnter(e, q.question_text)}
                                        onMouseLeave={handleQMouseLeave}
                                        className="cursor-help block w-full truncate select-none text-slate-700 hover:text-orange-600 transition-colors text-sm"
                                      >
                                        {getCleanSnippet(q.question_text)}
                                      </div>
                                      {isAlreadyMapped && (
                                        <span className="shrink-0 text-[9px] bg-orange-100 text-orange-700 px-1 py-0.5 rounded font-bold">
                                          Mapped
                                        </span>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell align="left">
                                    {q.category_name || (q.categoryMaps && q.categoryMaps.length > 0 ? q.categoryMaps.map(cm => cm.category?.category_name).filter(Boolean).join(", ") : null) || "—"}
                                  </TableCell>
                                  <TableCell align="left">
                                    {q.questionType?.type_name || "—"}
                                  </TableCell>
                                  <TableCell align="left">
                                    <span
                                      className="font-normal text-sm capitalize"
                                      style={{ color: getDifficultyColor(q.difficultyStatus, q.difficulty_level) }}
                                    >
                                      {q.difficultyStatus?.display_label || q.difficulty_level || "—"}
                                    </span>
                                  </TableCell>
                                  <TableCell align="center" className="font-medium text-slate-700">
                                    {q.assigned_marks ?? q.difficultyStatus?.default_marks ?? 1}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>

                    {/* Bottom Action Row: Add To Section (Left) + Selected Count + Pagination (Right) */}
                    <div className="flex-shrink-0 border-t border-gray-200 pt-3 bg-white mt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={addSelectedQuestionsToSection}
                          disabled={Object.keys(selectedQuestions).length === 0}
                          className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                        >
                          Add To Section
                        </button>
                        <span className="text-xs text-gray-600 font-semibold">
                          {Object.keys(selectedQuestions).length} questions selected
                        </span>
                      </div>

                      {/* Grid Pagination */}
                      {questionsPool.length > 0 && (
                        <div className="shrink-0">
                          <Pagination
                            currentPage={poolPage}
                            totalPages={poolTotalPages}
                            onPageChange={(p) => fetchQuestionsPool(p)}
                            itemsPerPage={poolLimit}
                            onLimitChange={handleLimitChange}
                            showTotalRecords={true}
                            totalRecords={poolTotalRecords}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-32 text-gray-400 text-sm">
                Please select or create a section in the left pane to add questions.
              </div>
            )}
          </div>
        </div>
      </div>

      {
        isLayer && (
          <FormActions
            className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
            submitting={submitting}
            onSave={onSave}
            onSaveAndContinue={onSaveAndContinue}
            onCancel={onCancel}
            showSaveAndContinue={isCreate}
          />
        )
      }
    </div>
  );
}
