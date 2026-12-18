import { useEffect, useState } from "react";
import { callApi } from "@/lib/api";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import { 
  CheckCircle2, AlertCircle, Clock, FileText, Check, X,
  BookOpen
} from "lucide-react";
import { renderInsertTables } from "@/utils/sqlParser.jsx";

export default function ViewPaperModal({ encryptedId, onClose }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeSectionId, setActiveSectionId] = useState(null);

  const normalizeImageUrls = (html) => {
    if (!html) return "";
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
    const fileServerRoot = API_BASE_URL.replace("/api", "");
    const regex = /(src|href)="([^"]*)"/g;
    return html.replace(regex, (match, attr, url) => {
      if (url.startsWith("http") || url.startsWith("data:") || url.startsWith("/")) {
        return `${attr}="${url}"`;
      }
      return `${attr}="${fileServerRoot}/${url}"`;
    });
  };

  const formatSqlOutputToTable = (outputStr) => {
    if (!outputStr || !outputStr.trim()) return null;
    let columns = [];
    let rows = [];

    const trimmed = outputStr.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === 'object' && parsed !== null) {
          columns = Array.isArray(parsed.columns) ? parsed.columns : [];
          rows = Array.isArray(parsed.rows) ? parsed.rows : (Array.isArray(parsed) ? parsed : []);
        }
      } catch (e) {}
    }

    if (columns.length === 0 && rows.length === 0) {
      const lines = trimmed.split("\n").filter(l => l.trim().length > 0);
      if (lines.length > 0) {
        columns = lines[0].split("|").map(s => s.trim());
        rows = lines.slice(1).map(l => l.split("|").map(s => s.trim()));
      }
    }

    return (
      <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-48 overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs font-mono bg-white">
          {columns.length > 0 && (
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
              <tr>
                {columns.map((col, cIdx) => (
                  <th key={cIdx} className="p-2 font-bold text-slate-700 border-r border-slate-200 last:border-r-0">
                    {String(col)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50 transition-colors">
                {(Array.isArray(row) ? row : [row]).map((cell, cIdx) => (
                  <td key={cIdx} className="p-2 border-r border-slate-100 last:border-r-0 text-slate-700">
                    {cell === null || cell === undefined ? <span className="italic text-slate-400">NULL</span> : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  useEffect(() => {
    if (encryptedId) {
      setLoading(true);
      callApi(`/question-papers/${encryptedId}/view`)
        .then(res => {
          if (res.data) {
            setData(res.data);
            if (res.data.sections?.length > 0) {
              setActiveSectionId(res.data.sections[0].paper_section_id);
            }
          }
        })
        .catch(err => console.error("Error loading paper details:", err))
        .finally(() => setLoading(false));
    }
  }, [encryptedId]);

  const activeSection = data?.sections?.find(s => s.paper_section_id === activeSectionId) || data?.sections?.[0];

  return (
    <Layer
      open={true}
      onClose={onClose}
      title="Paper Structure Details"
      widthClass="max-w-6xl"
      scrollable={false}
    >
      {loading && (
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      )}

      {!loading && !data && (
        <div className="flex flex-1 items-center justify-center text-gray-500">
          Failed to load question paper details.
        </div>
      )}

      {!loading && data && (
        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
          {/* Left Column: Drive details, Metrics, Sections */}
          <div className="w-full md:w-[300px] flex-shrink-0 border-b md:border-b-0 md:border-r border-gray-200 flex flex-col overflow-y-auto bg-gray-50/50">
            <div className="p-3.5 space-y-3">
              {/* Paper details Card */}
              <div className="bg-white border border-gray-200 rounded-lg p-3.5 shadow-sm space-y-2">
                <div className="flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-500 mt-0.5" />
                  <div>
                    <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Paper Info</h4>
                    <p className="text-sm font-bold text-gray-800 leading-tight">{data.paper.title}</p>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-2.5 space-y-1.5">
                  <div className="flex justify-between text-xs text-gray-700">
                    <span className="text-gray-400">Category:</span>
                    <span className="font-semibold text-gray-900">{data.paper.category_name || "—"}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-700">
                    <span className="text-gray-400">Designation:</span>
                    <span className="font-semibold text-gray-900">{data.paper.designation_name || "—"}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-700">
                    <span className="text-gray-400">Difficulty:</span>
                    <span className="font-semibold text-gray-900 capitalize">{data.paper.difficultyStatus?.display_label || "—"}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-700">
                    <span className="text-gray-400">Duration:</span>
                    <span className="font-semibold text-gray-900">{data.paper.duration_minutes || "—"} Min</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-700">
                    <span className="text-gray-400">Total Marks:</span>
                    <span className="font-semibold text-gray-900">{data.paper.total_marks || "—"} Marks</span>
                  </div>
                </div>
              </div>

              {/* Description Card */}
              {data.paper.description && (
                <div className="bg-white border border-gray-200 rounded-lg p-3.5 shadow-sm space-y-1">
                  <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Description</h4>
                  <p className="text-xs text-gray-650 italic leading-relaxed">{data.paper.description}</p>
                </div>
              )}

              {/* Section selection list */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest block px-1">Paper Sections</span>
                <div className="space-y-2">
                  {data.sections.map((sec) => {
                    const isActive = sec.paper_section_id === activeSectionId;
                    return (
                      <button
                        key={sec.paper_section_id}
                        onClick={() => setActiveSectionId(sec.paper_section_id)}
                        className={`w-full text-left p-3 rounded-lg border transition-all ${isActive
                            ? "bg-indigo-50 border-indigo-300 shadow-sm"
                            : "bg-white border-gray-200 hover:border-indigo-200 hover:bg-gray-50/50"
                          }`}
                        type="button"
                      >
                        <div className="flex justify-between items-center">
                          <span className={`text-sm font-bold ${isActive ? "text-indigo-900" : "text-gray-800"}`}>
                            {sec.name}
                          </span>
                          <span className="text-xs font-bold text-gray-500">
                            {sec.questions.length} Qs
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 mt-2 text-xs font-semibold text-gray-500 border-t border-gray-100 pt-1.5">
                          <div className="text-left">
                            <span className="block text-[9px] text-blue-800 font-bold uppercase tracking-tight">TOTAL</span>
                            {sec.questions.length} Questions
                          </div>
                          <div className="text-right">
                            <span className="block text-[9px] text-pink-400 font-bold uppercase tracking-tight">TIME</span>
                            {sec.max_allowed_minutes ? `${sec.max_allowed_minutes} Min` : "N/A"}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Active section question lists */}
          <div className="flex-1 flex flex-col overflow-hidden bg-white">
            {activeSection ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Section Title details */}
                <div className="bg-slate-50 border-b border-gray-200 px-4 py-2.5 flex-shrink-0 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800 leading-snug">{activeSection.name}</h3>
                    {activeSection.instruction_text && (
                      <p className="text-xs text-gray-500 mt-1 leading-tight">{activeSection.instruction_text}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold text-gray-500 flex-shrink-0">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-gray-450" />
                      {activeSection.questions.length} Questions
                    </span>
                    {activeSection.max_allowed_minutes && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-gray-450" />
                        Time: {activeSection.max_allowed_minutes} Min
                      </span>
                    )}
                  </div>
                </div>

                {/* Scrollable Questions list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Section Instruction text banner */}
                  {activeSection.instruction_text && (
                    <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2 shadow-xs">
                      <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block uppercase tracking-wider text-[9px] mb-0.5">Section Instructions</span>
                        <p className="leading-relaxed">{activeSection.instruction_text}</p>
                      </div>
                    </div>
                  )}

                  {activeSection.questions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                      <AlertCircle className="w-10 h-10 text-gray-300 mb-2" />
                      <p className="text-xs font-semibold">No questions mapped to this section.</p>
                    </div>
                  ) : (
                    activeSection.questions.map((q, qIdx) => (
                      <div key={q.paper_question_id || qIdx} className="bg-white border border-gray-250 rounded-xl shadow-sm p-4 transition-all duration-200">
                        {/* Question Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2 mb-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded bg-indigo-50 border border-indigo-150 flex items-center justify-center text-[10px] font-bold text-indigo-700">
                              {qIdx + 1}
                            </span>
                            <span className="text-[10px] font-bold text-gray-500 tracking-wider">
                              {q.question_code}
                            </span>
                            <span className="px-1.5 py-0.5 bg-gray-100 border border-gray-200 text-[8px] font-bold text-gray-600 rounded uppercase tracking-wider">
                              {q.question_type?.type_name || "MCQ"}
                            </span>
                            {q.is_required === 1 && (
                              <span className="px-1.5 py-0.5 bg-rose-50 border border-rose-150 text-[8px] font-bold text-rose-600 rounded uppercase tracking-wider">
                                Required
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 bg-gray-50 border border-gray-200 text-[8px] font-bold text-gray-500 rounded uppercase tracking-wider">
                              {q.difficulty_level?.toLowerCase()}
                            </span>
                            <span className="text-[11px] font-semibold text-gray-600">
                              Marks: <span className="font-extrabold">{q.assigned_marks !== undefined ? `${q.assigned_marks}` : "0.00"}</span>
                            </span>
                          </div>
                        </div>

                        {/* Question content */}
                        <div className="space-y-3">
                          <div
                            className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed html-question-text"
                            dangerouslySetInnerHTML={{ __html: normalizeImageUrls(q.question_text) }}
                          />

                          {q.instruction_text && (
                            <div className="p-2.5 bg-slate-100/60 border border-gray-200/50 rounded-lg text-[11px] text-slate-500 font-medium flex gap-2">
                              <AlertCircle className="h-3.5 w-3.5 text-slate-455 flex-shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-slate-700 block uppercase tracking-wider text-[8px]">Instruction</span>
                                {q.instruction_text}
                              </div>
                            </div>
                          )}

                          {/* MCQ Options snapshots */}
                          {q.options && q.options.length > 0 && (() => {
                            const sortedOptions = q.options.slice().sort((a, b) => {
                              const posA = a.position !== undefined && a.position !== null ? parseFloat(a.position) : 0;
                              const posB = b.position !== undefined && b.position !== null ? parseFloat(b.position) : 0;
                              if (posA !== posB) return posA - posB;
                              const keyA = (a.option_key || '').toUpperCase();
                              const keyB = (b.option_key || '').toUpperCase();
                              if (keyA && keyB) return keyA.localeCompare(keyB);
                              return (a.option_id || 0) - (b.option_id || 0);
                            });

                            return (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                                {sortedOptions.map((opt, idx) => {
                                  const isCorrect = opt.is_correct === 1 || opt.is_correct === true;
                                  return (
                                    <div
                                      key={opt.option_id || idx}
                                      className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition-all break-words ${
                                        isCorrect
                                          ? "border-green-300 bg-green-50/30 text-green-955 font-medium"
                                          : "border-gray-200 bg-white text-gray-700"
                                      }`}
                                      style={{ minWidth: 0 }}
                                    >
                                      <div className={`mt-0.5 w-6 h-6 rounded flex items-center justify-center flex-shrink-0 border font-bold text-xs ${
                                        isCorrect 
                                          ? "bg-green-100 border-green-300 text-green-800" 
                                          : "bg-gray-100 border-gray-200 text-gray-650"
                                      }`}>
                                        {opt.option_key || String.fromCharCode(65 + idx)}
                                      </div>
                                      <div className="flex-1 min-w-0 pt-0.5 break-words" style={{ wordBreak: "break-word" }}>
                                        <div 
                                          className="leading-relaxed prose prose-slate max-w-none text-xs break-words" 
                                          style={{ wordBreak: "break-word" }}
                                          dangerouslySetInnerHTML={{ __html: normalizeImageUrls(opt.option_text) }} 
                                        />
                                      </div>
                                      {isCorrect && <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 ml-2 mt-1" />}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}

                          {/* Coding Question Reference Solution & Test Cases */}
                          {q.question_type?.type_code === 'CODING' && (
                            <div className="space-y-3 pt-2 animate-fadeIn">
                              {q.answer_text && (
                                <div>
                                  <div className="flex items-center bg-emerald-50/50 px-3 py-1.5 rounded-t-lg border border-emerald-200 border-b-0">
                                    <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650" />
                                      Reference Solution {q.answer_language_label ? `(${q.answer_language_label})` : ''}
                                    </span>
                                  </div>
                                  <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
                                    <code>{q.answer_text}</code>
                                  </pre>
                                </div>
                              )}

                              {q.test_cases && q.test_cases.length > 0 && (() => {
                                const config = (() => {
                                  if (!q.config_json) return {};
                                  if (typeof q.config_json === 'string') {
                                    try {
                                      return JSON.parse(q.config_json);
                                    } catch (e) {
                                      return {};
                                    }
                                  }
                                  return q.config_json;
                                })();
                                const params = config.arguments || config.parameters || [];
                                const returnType = config.return_type || "";

                                return (
                                  <div className="mt-2">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                      Test Cases ({q.test_cases.length})
                                    </span>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs">
                                          <thead>
                                            <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-semibold text-[10px]">
                                              <th className="px-3 py-2 font-bold w-12 text-center">#</th>
                                              <th className="px-3 py-2 font-bold w-20">Type</th>
                                              <th className="px-3 py-2 font-bold">Inputs</th>
                                              <th className="px-3 py-2 font-bold">
                                                Expected Output {returnType ? `(${returnType})` : ""}
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-gray-100 font-medium">
                                            {q.test_cases.map((tc, index) => {
                                              const inputLines = (tc.input_data || "").split("\n");
                                              return (
                                                <tr key={tc.test_case_id || index} className="hover:bg-slate-50/50 transition-colors">
                                                  <td className="px-3 py-2 text-center text-slate-400 font-semibold">
                                                    {index + 1}
                                                  </td>
                                                  <td className="px-3 py-2">
                                                    <span className={`inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                                                      tc.is_hidden 
                                                        ? "bg-purple-50 text-purple-700 border border-purple-100" 
                                                        : "bg-blue-50 text-blue-700 border border-blue-100"
                                                    }`}>
                                                      {tc.is_hidden ? "Hidden" : "Visible"}
                                                    </span>
                                                  </td>
                                                  <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[300px]">
                                                    {params.length > 0 ? (
                                                      <div className="space-y-1">
                                                        {params.map((param, pIdx) => {
                                                          const val = inputLines[pIdx] !== undefined ? inputLines[pIdx] : "";
                                                          return (
                                                            <div key={pIdx} className="flex items-center gap-1.5 flex-wrap">
                                                              <span className="font-bold text-indigo-600">{param.name}</span>
                                                              <span className="text-slate-400">({param.type})</span>
                                                              <span className="text-slate-500">=</span>
                                                              <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-805 font-bold">{val}</span>
                                                            </div>
                                                          );
                                                        })}
                                                      </div>
                                                    ) : (
                                                      tc.input_data || <span className="italic text-slate-300">None</span>
                                                    )}
                                                  </td>
                                                  <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[200px] whitespace-pre-wrap" title={tc.expected_output}>
                                                    {tc.expected_output || <span className="italic text-slate-300">None</span>}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          )}

                          {/* SQL Query Question Reference Solution & Test Cases */}
                          {q.question_type?.type_code === 'SQL_QUERY' && (() => {
                            const config = (() => {
                              if (!q.config_json) return {};
                              if (typeof q.config_json === 'string') {
                                try {
                                  return JSON.parse(q.config_json);
                                } catch (e) {
                                  return {};
                                }
                              }
                              return q.config_json;
                            })();

                            return (
                              <div className="space-y-4 pt-2 animate-fadeIn">
                                <div className="flex flex-wrap gap-2.5 mb-2">
                                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                    config.order_matters 
                                      ? "bg-indigo-55 text-indigo-700 border-indigo-200" 
                                      : "bg-slate-50 text-slate-500 border-slate-200"
                                  }`}>
                                    <span>Strict Row Order Matching:</span>
                                    <span className="uppercase">{config.order_matters ? "Enabled" : "Disabled"}</span>
                                  </div>
                                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                    config.check_column_names 
                                      ? "bg-indigo-55 text-indigo-700 border-indigo-200" 
                                      : "bg-slate-50 text-slate-500 border-slate-200"
                                  }`}>
                                    <span>Check Column Names Matching:</span>
                                    <span className="uppercase">{config.check_column_names ? "Enabled" : "Disabled"}</span>
                                  </div>
                                </div>

                                {config.schema_sql && (
                                  <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                      Schema SQL (DDL)
                                    </span>
                                    <pre className="bg-slate-900 text-indigo-300 p-3.5 font-mono text-[11px] rounded-lg overflow-x-auto leading-relaxed shadow-inner max-h-[180px]">
                                      <code>{config.schema_sql}</code>
                                    </pre>
                                  </div>
                                )}

                                {config.starter_sql && (
                                  <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                      Starter Template SQL
                                    </span>
                                    <pre className="bg-slate-900 text-slate-300 p-3.5 font-mono text-[11px] rounded-lg overflow-x-auto leading-relaxed shadow-inner max-h-[120px]">
                                      <code>{config.starter_sql}</code>
                                    </pre>
                                  </div>
                                )}

                                {q.answer_text && (
                                  <div>
                                    <div className="flex items-center bg-emerald-50/50 px-3 py-1.5 rounded-t-lg border border-emerald-200 border-b-0">
                                      <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650" />
                                        Reference Solution SQL
                                      </span>
                                    </div>
                                    <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
                                      <code>{q.answer_text}</code>
                                    </pre>
                                  </div>
                                )}

                                {q.test_cases && q.test_cases.length > 0 && (
                                  <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                                      Test Cases ({q.test_cases.length})
                                    </span>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
                                      <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-xs">
                                          <thead>
                                            <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-semibold text-[10px]">
                                              <th className="px-3 py-2 font-bold w-12 text-center">#</th>
                                              <th className="px-3 py-2 font-bold w-20">Type</th>
                                              <th className="px-3 py-2 font-bold">Seed SQL (Input Data)</th>
                                              <th className="px-3 py-2 font-bold">Expected Output</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-gray-100 font-medium">
                                            {q.test_cases.map((tc, index) => (
                                              <tr key={tc.test_case_id || index} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-3 py-2 text-center text-slate-400 font-semibold">
                                                  {index + 1}
                                                </td>
                                                <td className="px-3 py-2">
                                                  <span className={`inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                                                    tc.is_hidden 
                                                      ? "bg-purple-50 text-purple-700 border border-purple-100" 
                                                      : "bg-blue-50 text-blue-700 border border-blue-100"
                                                  }`}>
                                                    {tc.is_hidden ? "Hidden" : "Visible"}
                                                  </span>
                                                </td>
                                                <td className="px-3 py-2 font-mono text-[10px] text-slate-605 max-w-[320px] whitespace-pre-wrap">
                                                  {renderInsertTables(config.schema_sql, tc.input_data) || <span className="italic text-slate-300">None</span>}
                                                </td>
                                                <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[200px]">
                                                  {tc.expected_output ? (
                                                    formatSqlOutputToTable(tc.expected_output)
                                                  ) : (
                                                    <span className="italic text-slate-300">None</span>
                                                  )}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {/* Explanation */}
                          {q.answer_explanation && (
                            <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-lg text-xs text-slate-700 leading-relaxed mt-3">
                              <span className="font-bold text-indigo-900 block uppercase tracking-wider text-[9px] mb-1">Answer Explanation</span>
                              <div dangerouslySetInnerHTML={{ __html: normalizeImageUrls(q.answer_explanation) }} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <p className="text-xs font-semibold">Select a section from the left side panel to start.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </Layer>
  );
}
