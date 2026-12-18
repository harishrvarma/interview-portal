import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAssessmentCandidatePaper } from "@/hooks/backend/assessmentCandidatePaper/useAssessmentCandidatePaper";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import { callApi } from "@/lib/api";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import {
  Eye, CheckCircle2, XCircle, AlertCircle, Calendar, Clock, Award, FileText, Check, X,
  Code2, Database, BookOpen, User, Settings, HelpCircle, AlertTriangle, Trash2,
  ChevronDown, ChevronRight
} from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Button from "@/components/backend/core/Button";
import Tooltip from "@/components/backend/core/Tooltip";
import FormActions from "@/components/backend/core/FormActions";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import { getTimeOptions } from "@/hooks/backend/assessment.js";
import OverlayLoader from "@/components/frontend/core/OverlayLoader";

// Format Percentile Rank cleanly
const formatPercentile = (val) => {
  if (val == null || val === "" || val === "—") return "—";
  const num = Number(val);
  if (isNaN(num)) return val;
  return parseFloat(num.toFixed(2)).toString();
};

const formatMarks = (val) => {
  if (val == null || val === "" || val === "—") return "0";
  const num = Number(val);
  if (isNaN(num)) return val;
  return parseFloat(num.toFixed(2)).toString();
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
const fileServerRoot = API_BASE_URL.replace("/api", "");

const normalizeImageUrls = (html) => {
  if (!html) return "";
  const regex = /(src|href)="([^"]*)"/g;
  return html.replace(regex, (match, attr, url) => {
    if (url.startsWith("http") || url.startsWith("data:") || url.startsWith("/")) {
      return `${attr}="${url}"`;
    }
    return `${attr}="${fileServerRoot}/${url}"`;
  });
};

// MCQ Single Choice Renderer
const MCQSingleRenderer = ({ question }) => {
  return (
    <div className="mt-2.5 space-y-2">
      {question.options.map((opt, idx) => {
        const isCorrect = opt.is_correct === 1 || opt.is_correct === true;
        const isSelected = Array.isArray(question.candidate_answer?.answer_json) && question.candidate_answer.answer_json.includes(opt.option_id);

        let optionClass = "border rounded-lg p-2.5 flex items-start gap-3 transition-colors text-xs ";
        if (isCorrect) {
          optionClass += "bg-emerald-50/30 border-emerald-300 text-emerald-950 font-medium";
        } else if (isSelected) {
          optionClass += "bg-rose-50/30 border-rose-200 text-rose-950 font-medium";
        } else {
          optionClass += "bg-white border-gray-200 text-gray-700 hover:bg-gray-50/50";
        }

        return (
          <div key={opt.option_id} className={optionClass}>
            <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border font-bold text-xs ${isCorrect ? "bg-emerald-100 border-emerald-300 text-emerald-800" :
              isSelected ? "bg-rose-100 border-rose-300 text-rose-800" :
                "bg-gray-100 border-gray-200 text-gray-650"
              }`}>
              {String.fromCharCode(65 + idx)}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div
                className="leading-relaxed prose prose-slate max-w-none text-xs"
                dangerouslySetInnerHTML={{ __html: normalizeImageUrls(opt.option_text) }}
              />
            </div>
            {isCorrect && <Icon icon={CheckCircle2} size={16} className="text-emerald-600 flex-shrink-0 ml-2 mt-1" />}
            {isSelected && !isCorrect && <Icon icon={XCircle} size={16} className="text-rose-600 flex-shrink-0 ml-2 mt-1" />}
          </div>
        );
      })}
    </div>
  );
};

// MCQ Multiple Choice Renderer
const MCQMultiRenderer = ({ question }) => {
  return (
    <div className="mt-2.5 space-y-2">
      {question.options.map((opt, idx) => {
        const isCorrect = opt.is_correct === 1 || opt.is_correct === true;
        const isSelected = Array.isArray(question.candidate_answer?.answer_json) && question.candidate_answer.answer_json.includes(opt.option_id);

        let optionClass = "border rounded-lg p-2.5 flex items-start gap-3 transition-colors text-xs ";
        if (isCorrect) {
          optionClass += "bg-emerald-50/30 border-emerald-300 text-emerald-950 font-medium";
        } else if (isSelected) {
          optionClass += "bg-rose-50/30 border-rose-205 text-rose-950 font-medium";
        } else {
          optionClass += "bg-white border-gray-200 text-gray-700 hover:bg-gray-50/50";
        }

        return (
          <div key={opt.option_id} className={optionClass}>
            <div className={`mt-0.5 w-6 h-6 rounded flex items-center justify-center flex-shrink-0 border font-bold text-xs ${isCorrect ? "bg-emerald-100 border-emerald-300 text-emerald-800" :
              isSelected ? "bg-rose-100 border-rose-300 text-rose-800" :
                "bg-gray-100 border-gray-200 text-gray-650"
              }`}>
              {String.fromCharCode(65 + idx)}
            </div>
            <div className="flex-1 min-w-0 pt-0.5">
              <div
                className="leading-relaxed prose prose-slate max-w-none text-xs"
                dangerouslySetInnerHTML={{ __html: normalizeImageUrls(opt.option_text) }}
              />
            </div>
            {isCorrect && <Icon icon={CheckCircle2} size={16} className="text-emerald-600 flex-shrink-0 ml-2 mt-1" />}
            {isSelected && !isCorrect && <Icon icon={XCircle} size={16} className="text-rose-600 flex-shrink-0 ml-2 mt-1" />}
          </div>
        );
      })}
    </div>
  );
};

// Descriptive Response Renderer
const DescriptiveRenderer = ({ question }) => {
  const ansText = question.candidate_answer?.answer_text;
  return (
    <div className="mt-2.5 space-y-1">
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Candidate Response</span>
      {ansText ? (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs sm:text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
          {ansText}
        </div>
      ) : (
        <div className="text-xs text-gray-400 italic">No response provided by candidate.</div>
      )}
    </div>
  );
};

// Code / SQL Editor Response Renderer
const CodeRenderer = ({ question }) => {
  const ansText = question.candidate_answer?.answer_text;
  const compilerOutput = question.candidate_answer?.compiler_output;
  const lang = question.candidate_answer_language_label || (Array.isArray(question.candidate_answer?.answer_json) ? question.candidate_answer.answer_json[0] : 'Language Unknown');
  const referenceSolution = question.answer_text;

  const answerLanguage = question.answer_language_label || '';

  const config = (() => {
    if (!question.config_json) return {};
    if (typeof question.config_json === 'string') {
      try {
        return JSON.parse(question.config_json);
      } catch (e) {
        return {};
      }
    }
    return question.config_json;
  })();
  const params = config.arguments || config.parameters || [];
  const returnType = config.return_type || "";

  let testCases = null;
  if (compilerOutput) {
    try {
      const parsed = JSON.parse(compilerOutput);
      if (Array.isArray(parsed)) {
        testCases = parsed;
      }
    } catch (e) {
      // Fallback to raw output
    }
  }

  const isSql = question.question_type?.type_code === 'SQL_QUERY';
  const passedCount = testCases ? testCases.filter(tc => tc.passed).length : 0;
  const totalCount = testCases ? testCases.length : 0;

  return (
    <div className="mt-2.5 space-y-3">
      {isSql && config.schema_sql && (
        <div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
            <Database className="w-3.5 h-3.5 text-slate-400" /> Schema SQL (DDL)
          </span>
          <pre className="bg-slate-900 text-indigo-300 p-3.5 font-mono text-[11px] rounded-lg overflow-x-auto leading-relaxed shadow-inner max-h-[180px]">
            <code>{config.schema_sql}</code>
          </pre>
        </div>
      )}

      <div>
        <div className="flex items-center bg-slate-100 px-3 py-1.5 rounded-t-lg border border-gray-200 border-b-0">
          <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-indigo-500" />
            Candidate Workspace {isSql ? '(SQL)' : `(${lang})`}
          </span>
        </div>
        {ansText ? (
          <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
            <code>{ansText}</code>
          </pre>
        ) : (
          <div className="text-xs text-gray-400 italic p-2.5 bg-gray-50 border border-gray-200 rounded-b-lg">
            No response code submitted.
          </div>
        )}
      </div>

      {(question.question_type?.type_code === 'CODING' || isSql) && referenceSolution && (
        <div className="mt-2">
          <div className="flex items-center bg-emerald-50/50 px-3 py-1.5 rounded-t-lg border border-emerald-200 border-b-0">
            <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650" />
              Reference Solution {isSql ? '(SQL)' : (answerLanguage ? `(${answerLanguage})` : '')}
            </span>
          </div>
          <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
            <code>{referenceSolution}</code>
          </pre>
        </div>
      )}

      {compilerOutput && (
        <div className="mt-2">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Execution Results
          </span>
          {testCases ? (
            <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
              <div className="bg-slate-50 border-b border-gray-200 px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-indigo-500" />
                  Test Cases: {passedCount} / {totalCount} Passed
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${passedCount === totalCount
                    ? "bg-emerald-100 text-emerald-800"
                    : passedCount > 0
                      ? "bg-amber-100 text-amber-800"
                      : "bg-rose-100 text-rose-800"
                  }`}>
                  {totalCount > 0 ? `${Math.round((passedCount / totalCount) * 100)}%` : "0%"}
                </span>
              </div>
              <div className="overflow-x-auto animate-fadeIn">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-semibold text-[10px]">
                      <th className="px-3 py-2 font-bold w-12 text-center">#</th>
                      <th className="px-3 py-2 font-bold w-20">Type</th>
                      <th className="px-3 py-2 font-bold">{isSql ? "Seed SQL (Input Data)" : "Inputs"}</th>
                      <th className="px-3 py-2 font-bold">
                        Expected Output {returnType ? `(${returnType})` : ""}
                      </th>
                      <th className="px-3 py-2 font-bold">Actual Output</th>
                      <th className="px-3 py-2 font-bold text-center w-24">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {testCases.map((tc, index) => {
                      const isPassed = tc.passed;
                      const inputLines = (tc.input_data || "").split("\n");
                      return (
                        <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-3 py-2 text-center text-slate-400 font-semibold">
                            {index + 1}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex px-1.5 py-0.5 rounded-md text-[9px] font-bold ${tc.is_hidden
                                ? "bg-purple-55 text-purple-700 border border-purple-100"
                                : "bg-blue-55 text-blue-700 border border-blue-100"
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
                                      <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-800 font-bold">{val}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              tc.input_data || <span className="italic text-slate-350">None</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[140px] whitespace-pre-wrap" title={tc.expected_output}>
                            {tc.expected_output || <span className="italic text-slate-350">None</span>}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[140px] whitespace-pre-wrap" title={tc.actual_output}>
                            {tc.actual_output || (
                              tc.status !== "Accepted" && tc.status ? (
                                <span className="text-rose-500 font-semibold">{tc.status}</span>
                              ) : (
                                <span className="italic text-slate-350">None</span>
                              )
                            )}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${isPassed
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : "bg-rose-50 text-rose-700 border border-rose-100"
                              }`}>
                              {isPassed ? (
                                <>
                                  <Check className="w-2.5 h-2.5" />
                                  Pass
                                </>
                              ) : (
                                <>
                                  <X className="w-2.5 h-2.5" />
                                  Fail
                                </>
                              )}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {testCases.some(tc => !tc.passed && (tc.stderr || tc.compile_output || tc.message)) && (
                <div className="bg-rose-50/20 border-t border-gray-200 p-3.5 space-y-2">
                  <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                    Failure Details & Logs
                  </span>
                  <div className="space-y-2">
                    {testCases.map((tc, index) => {
                      if (tc.passed || (!tc.stderr && !tc.compile_output && !tc.message)) return null;
                      return (
                        <div key={index} className="text-[10px] bg-rose-50/40 border border-rose-100 rounded-lg p-2.5">
                          <div className="font-bold text-rose-900 mb-1 flex items-center gap-1">
                            <span>Test Case #{index + 1} ({tc.is_hidden ? "Hidden" : "Visible"})</span>
                            <span className="text-rose-350">&middot;</span>
                            <span className="font-mono text-slate-600 font-bold">{tc.status}</span>
                          </div>
                          {tc.compile_output && (
                            <div className="mb-1.5">
                              <span className="font-semibold text-rose-800 block mb-0.5">Compile Log:</span>
                              <pre className="bg-slate-900 text-rose-100 p-2 font-mono rounded overflow-x-auto leading-relaxed max-h-[80px]">{tc.compile_output}</pre>
                            </div>
                          )}
                          {tc.stderr && (
                            <div className="mb-1.5">
                              <span className="font-semibold text-rose-800 block mb-0.5">Stderr:</span>
                              <pre className="bg-slate-900 text-rose-100 p-2 font-mono rounded overflow-x-auto leading-relaxed max-h-[80px]">{tc.stderr}</pre>
                            </div>
                          )}
                          {tc.message && (
                            <div>
                              <span className="font-semibold text-rose-800 block mb-0.5">Message:</span>
                              <div className="bg-white border border-rose-100 px-2 py-1 font-mono rounded text-slate-700">{tc.message}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <pre className="bg-black text-gray-250 p-2.5 font-mono text-[11px] rounded-lg overflow-x-auto border border-gray-850 leading-normal">
              <code>{compilerOutput}</code>
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

// Ordering Sequence Renderer
const OrderingRenderer = ({ question }) => {
  const optOrder = question.candidate_answer?.answer_json || [];

  const optionsMap = {};
  question.options.forEach(o => {
    optionsMap[o.option_id] = o;
  });

  const candidateSeq = optOrder.map(id => optionsMap[id]).filter(Boolean);

  const correctSeq = [...question.options].sort((a, b) => {
    return (a.correct_position || a.position || 0) - (b.correct_position || b.position || 0);
  });

  return (
    <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-3">
      <div>
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1.5">Candidate's Sequence</span>
        {candidateSeq.length > 0 ? (
          <div className="space-y-1.5">
            {candidateSeq.map((opt, idx) => {
              const correctOpt = correctSeq[idx];
              const isMatch = correctOpt && correctOpt.option_id === opt.option_id;

              return (
                <div key={opt.option_id} className={`flex items-center gap-2.5 p-2 border rounded-lg text-xs ${isMatch ? "bg-emerald-50/30 border-emerald-300 text-emerald-950" : "bg-rose-50/30 border-rose-200 text-rose-955"
                  }`}>
                  <span className="font-bold text-xs">{idx + 1}.</span>
                  <span className="flex-1 whitespace-pre-wrap">{opt.option_text}</span>
                  {isMatch ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <X className="w-3.5 h-3.5 text-rose-600" />}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-xs text-gray-400 italic">No sequence submitted.</div>
        )}
      </div>

      <div>
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1.5">Correct Sequence</span>
        <div className="space-y-1.5">
          {correctSeq.map((opt, idx) => (
            <div key={opt.option_id} className="flex items-center gap-2.5 p-2 border border-emerald-100 bg-emerald-50/10 text-emerald-900 rounded-lg text-xs font-medium">
              <span className="font-bold text-xs">{idx + 1}.</span>
              <span className="flex-1 whitespace-pre-wrap">{opt.option_text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Fallback Renderer for unknown question types
const FallbackRenderer = ({ question }) => {
  return (
    <div className="mt-2.5 p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs">
      <div className="text-[9px] text-gray-400 uppercase font-bold mb-1">Raw Response JSON</div>
      <pre className="font-mono text-xs overflow-x-auto text-gray-800">
        {JSON.stringify(question.candidate_answer, null, 2)}
      </pre>
    </div>
  );
};

const QUESTION_RENDERERS = {
  radio: MCQSingleRenderer,
  checkbox: MCQMultiRenderer,
  textarea: DescriptiveRenderer,
  editor: CodeRenderer,
  dragdrop: OrderingRenderer
};

const formatDuration = (seconds) => {
  if (seconds == null) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
};

// Main Grid Cell Renderer
function renderCell(columnCode, row, showArchivedRecords) {
  const val = row[columnCode];
  switch (columnCode) {
    case "assessment_id":
      return row.assessment_id && (Number(row.assessment_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
        <Link
          to={`/admin/assessments?assessment_id=${row.assessment_id}`}
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
        >
          {row.assessment || "—"}
        </Link>
      ) : (row.assessment || "—");
    case "paper_id":
      return row.paper_id && (Number(row.paper_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
        <Link
          to={row.assessment_paper_id ? `/admin/assessment-papers?assessment_paper_id=${row.assessment_paper_id}` : `/admin/assessment-papers?paper_id=${row.paper_id}`}
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
        >
          {row.paper || "—"}
        </Link>
      ) : (row.paper || "—");
    case "candidate_name":
      return row.assessment_candidate_id && (Number(row.candidate_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
        <Link
          to={`/admin/assessments/candidates?assessment_candidate_id=${row.assessment_candidate_id}`}
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
        >
          {row.candidate_name || "—"}
        </Link>
      ) : (row.candidate_name || "—");
    case "candidate_email":
      return row.candidate_email || "—";
    case "candidate_paper_status_id": {
      const val = row.status;
      if (!val || val === "—") return "—";
      const bgcolor = row.status_bgcolor;
      const description = row.status_description;
      return (
        <span
          style={bgcolor ? { color: bgcolor } : undefined}
          title={description || val}
          className={`font-semibold cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
        >
          {val}
        </span>
      );
    }
    case "final_result":
      if (val === 1 || val === "1") return "PASS";
      if (val === 2 || val === "2") return "FAIL";
      return "—";
    case "started_at":
    case "submitted_at":
    case "last_activity_at":
    case "candidate_start_at":
    case "candidate_end_at":
    case "evaluated_at":
      if (val && val !== "—") {
        const date = new Date(val);
        if (!isNaN(date.getTime())) {
          const formattedDate = date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
          });
          const formattedTime = date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          });
          return (
            <div className="flex flex-col gap-1 py-0.5">
              <div className="flex items-center gap-1 text-xs text-gray-700 font-semibold">
                <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span>{formattedTime}</span>
              </div>
            </div>
          );
        }
      }
      return "—";
    default:
      return val ?? "—";
  }
}

function AssessmentCandidatePaperGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentCandidatePaper({
    defaultSortBy: defaultSort?.field || "result_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  const [selectedResultId, setSelectedResultId] = useState(null);
  const [layerOpen, setLayerOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState(null);
  const [editSettingsRow, setEditSettingsRow] = useState(null);
  const [editSettingsOpen, setEditSettingsOpen] = useState(false);
  const [extendSettingsRow, setExtendSettingsRow] = useState(null);
  const [extendSettingsOpen, setExtendSettingsOpen] = useState(false);
  const [diagnosticsRow, setDiagnosticsRow] = useState(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [selectedViolationRow, setSelectedViolationRow] = useState(null);
  const [violationLayerOpen, setViolationLayerOpen] = useState(false);
  const [selectedCapturesRow, setSelectedCapturesRow] = useState(null);
  const [capturesLayerOpen, setCapturesLayerOpen] = useState(false);

  const customRenderCell = (columnCode, row, showArchivedRecords, isExport) => {
    if (columnCode === "extra_time_minutes") {
      const minutes = parseInt(row.extra_time_minutes) || 0;
      if (isExport === true) {
        return minutes > 0 ? `${minutes} min(s)` : "";
      }
      return (
        <div
          className="cursor-pointer hover:bg-gray-100/80 px-2 py-1 rounded inline-flex items-center gap-1 select-none"
          onClick={(e) => {
            e.stopPropagation();
            setExtendSettingsRow(row);
            setExtendSettingsOpen(true);
          }}
        >
          {minutes > 0 ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-150">
              +{minutes} min(s)
            </span>
          ) : (
            <span className="text-gray-400 hover:text-indigo-600 transition-colors">+ Add time</span>
          )}
        </div>
      );
    }
    if (columnCode === "violation_count") {
      const count = parseInt(row.violation_count) || 0;
      if (count > 0) {
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedViolationRow(row);
              setViolationLayerOpen(true);
            }}
            className="text-rose-600 hover:text-rose-900 font-bold hover:underline cursor-pointer focus:outline-none"
            type="button"
          >
            Yes ({count})
          </button>
        );
      }
      return <span className="text-gray-500">No</span>;
    }
    if (columnCode === "captured_images" || columnCode === "captured_images_count") {
      const count = parseInt(row.captured_images_count || row.captured_images) || 0;
      if (count > 0) {
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCapturesRow(row);
              setCapturesLayerOpen(true);
            }}
            className="text-indigo-600 hover:text-indigo-900 font-bold hover:underline cursor-pointer focus:outline-none"
            type="button"
          >
            {count}
          </button>
        );
      }
      return <span className="text-gray-400">0</span>;
    }
    return renderCell(columnCode, row, showArchivedRecords);
  };

  useEffect(() => {
    col.fetchInitialData();

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token') || sessionStorage.getItem('token');
    const socket = connectSocket('admin', token);

    const handleConnect = () => {
      console.log('[Socket] Admin connected, emitting admin_join...');
      socket.emit('admin_join', {}, (res) => {
        if (res && res.success) {
          console.log('[Socket] Admin joined monitoring room successfully.');
        } else {
          console.warn('[Socket] Admin failed to join monitoring room:', res?.message);
        }
      });
    };

    socket.on('connect', handleConnect);
    if (socket.connected) {
      handleConnect();
    }

    socket.on('violation_logged', (data) => {
      console.log('[Socket] Real-time violation logged:', data);
      col.fetchInitialData();
    });

    return () => {
      if (socket) {
        socket.off('connect', handleConnect);
        socket.off('violation_logged');
      }
      disconnectSocket();
    };
  }, []);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!selectedResultId) return;
      try {
        setDetailLoading(true);
        const res = await callApi(`/assessment-candidate-papers/${selectedResultId}`);
        if (res && res.success) {
          setDetailData(res.data);
          if (res.data?.sections?.length > 0) {
            setActiveSectionId(res.data.sections[0].section_id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setDetailLoading(false);
      }
    };
    if (layerOpen && selectedResultId) {
      fetchDetail();
    } else {
      setDetailData(null);
      setActiveSectionId(null);
    }
  }, [layerOpen, selectedResultId]);

  const allColumns = config?.columns || [];

  const activeSection = detailData?.sections?.find(s => s.section_id === activeSectionId) || detailData?.sections?.[0];

  return (
    <>
      <Grid
        title={entityName || "Candidate Results"}
        fetchUrl={col.baseUrl}
        showRowActions={true}

        rows={col.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        setVisibleColumns={setVisibleColumns}
        massactions={massactions}
        onMassActionSuccess={(msg) => {
          col.fetchInitialData();
          showFlash("success", msg || "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => {
          showFlash("error", msg || "Mass action failed.");
        }}

        orderBy={col.orderBy}
        sortOrder={col.sortOrder}
        onSort={col.handleSort}

        currentPage={col.currentPage}
        totalPages={col.totalPages}
        totalRecords={col.totalRecords}
        itemsPerPage={col.itemsPerPage}
        onPageChange={col.handlePageChange}
        onLimitChange={col.handleLimitChange}

        loading={col.loading}
        tableLoading={col.tableLoading}

        filterValues={col.filterValues}
        filterOpen={col.filterOpen}
        filterActive={col.filterActive}
        setFilterOpen={col.setFilterOpen}
        onSearch={col.handleSearch}
        onReset={col.handleReset}

        renderCell={(columnCode, row, isExport) => customRenderCell(columnCode, row, col.collection?.show_archived_records, isExport)}
        renderRowActions={(row) => (
          <div className="flex items-center justify-center gap-1">
            <Tooltip label="View Details" align="right">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedResultId(row.candidate_paper_id);
                  setLayerOpen(true);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
                type="button"
              >
                <Icon icon={Eye} size={14} />
              </button>
            </Tooltip>
            <Tooltip label="Edit Candidate Paper Settings" align="right">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditSettingsRow(row);
                  setEditSettingsOpen(true);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
                type="button"
              >
                <Icon icon={Settings} size={14} />
              </button>
            </Tooltip>
            <Tooltip label="Check Participant Visibility Diagnostics" align="right">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDiagnosticsRow(row);
                  setDiagnosticsOpen(true);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
                type="button"
              >
                <Icon icon={HelpCircle} size={14} />
              </button>
            </Tooltip>
          </div>
        )}
      />

      <Layer
        open={layerOpen}
        onClose={() => {
          setLayerOpen(false);
          setSelectedResultId(null);
        }}
        title="Candidate Assessment Paper Result"
        widthClass="max-w-8xl"
        scrollable={false}
      >
        {detailLoading && (
          <div className="flex flex-1 items-center justify-center">
            <Spinner />
          </div>
        )}

        {!detailLoading && detailData && (
          <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
            {/* Left Column: Drive details, Metrics, Sections */}
            <div className="w-full md:w-[380px] flex-shrink-0 border-b md:border-b-0 md:border-r border-gray-200 flex flex-col overflow-y-auto bg-gray-50/50">
              <div className="p-3.5 space-y-3">
                {/* Drive & Candidate Card */}
                <div className="bg-white border border-gray-200 rounded-lg p-3.5 shadow-sm space-y-2">
                  <div className="flex items-start gap-2">
                    <Icon icon={User} className="w-4 h-4 text-indigo-500 mt-0.5" />
                    <div>
                      <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Candidate</h4>
                      <p className="text-sm font-bold text-gray-800 leading-tight">{detailData.result.candidate_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{detailData.result.candidate_email}</p>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-2.5 flex items-start gap-2">
                    <Icon icon={BookOpen} className="w-4 h-4 text-indigo-500 mt-0.5" />
                    <div>
                      <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Assessment & Paper</h4>
                      <p className="text-xs text-gray-700 leading-tight">
                        Drive: <span className="font-semibold text-gray-900">{detailData.result.assessment_title}</span>
                      </p>
                      <p className="text-xs text-gray-700 mt-1 leading-tight">
                        Paper: <span className="font-semibold text-gray-900">{detailData.result.paper_title}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Score & Result Card */}
                <div className="bg-white border border-gray-200 rounded-lg p-3.5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Overall Status</span>
                    {detailData.result.final_result === 1 ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        PASS
                      </span>
                    ) : detailData.result.final_result === 2 ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border bg-rose-50 text-rose-700 border-rose-200">
                        FAIL
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-gray-400">Not Evaluated</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-gray-100">
                    <div>
                      <span className="text-[11px] font-bold text-gray-400 uppercase block">Obtained Marks</span>
                      <span className="text-base font-extrabold text-slate-800">
                        {formatMarks(detailData.result.obtained_marks)} <span className="text-xs font-normal text-gray-500">/ {formatMarks(detailData.result.total_marks)}</span>
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-gray-400 uppercase block">Percentage</span>
                      <span className="text-base font-extrabold text-slate-800">{detailData.result.percentage}%</span>
                    </div>
                  </div>

                  {Number(detailData.result.negative_marks) > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <span className="text-[11px] font-bold text-gray-400 uppercase block font-semibold text-rose-600">Negative Marks</span>
                        <span className="text-sm font-bold text-rose-600">-{formatMarks(detailData.result.negative_marks)}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-gray-400 uppercase block font-semibold text-indigo-600">Net Score</span>
                        <span className="text-sm font-bold text-slate-700">
                          {formatMarks(Number(detailData.result.obtained_marks) - Number(detailData.result.negative_marks))}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                    <div>
                      <span className="text-[11px] font-bold text-gray-400 uppercase block">Percentile</span>
                      <span className="text-sm font-bold text-slate-700">{formatPercentile(detailData.result.percentile_rank)}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-gray-400 uppercase block">Evaluated At</span>
                      <span className="text-xs font-medium text-slate-650 leading-none">
                        {detailData.result.evaluated_at ? new Date(detailData.result.evaluated_at).toLocaleDateString() : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section selection list */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest block px-1">Paper Sections</span>
                  <div className="space-y-2">
                    {detailData.sections.map((sec) => {
                      const isActive = sec.section_id === activeSectionId;
                      return (
                        <button
                          key={sec.section_id}
                          onClick={() => setActiveSectionId(sec.section_id)}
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
                              {formatMarks(sec.obtained_marks)} / {formatMarks(sec.total_marks)} Marks
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-1 mt-2 text-xs font-semibold text-center text-gray-500 border-t border-gray-100 pt-1.5">
                            <div>
                              <span className="block text-[9px] text-blue-800 font-bold uppercase tracking-tight">TOTAL</span>
                              {sec.total_questions}
                            </div>
                            <div>
                              <span className="block text-[9px] text-emerald-600 font-bold uppercase tracking-tight">CORRECT</span>
                              {sec.correct_answers}
                            </div>
                            <div>
                              <span className="block text-[9px] text-rose-600 font-bold uppercase tracking-tight">WRONG</span>
                              {sec.wrong_answers}
                            </div>
                            <div>
                              <span className="block text-[9px] text-amber-600 font-bold uppercase tracking-tight">SKIPPED</span>
                              {sec.skipped_questions}
                            </div>
                            <div>
                              <span className="block text-[9px] text-pink-400 font-bold uppercase tracking-tight">TIME</span>
                              <span className="block mt-0.5 leading-none text-[10px]">
                                {sec.fixed_time === 1 ? formatDuration(sec.time_consumed_seconds) : "N/A"}
                              </span>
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
                      <h3 className="text-sm font-extrabold text-slate-800 leading-none">{activeSection.name}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold text-gray-500">
                      <span className="flex items-center gap-1">
                        <Icon icon={FileText} className="w-3.5 h-3.5 text-gray-450" />
                        {activeSection.questions.length} Questions
                      </span>
                      {activeSection.fixed_time === 1 && (
                        <span className="flex items-center gap-1">
                          <Icon icon={Clock} className="w-3.5 h-3.5 text-gray-450" />
                          Spent: {formatDuration(activeSection.time_consumed_seconds)} / {activeSection.max_allowed_minutes}m
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Scrollable Questions list */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {activeSection.questions.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                        <Icon icon={AlertCircle} className="w-10 h-10 text-gray-300 mb-2" />
                        <p className="text-xs font-semibold">No questions mapped to this section.</p>
                      </div>
                    ) : (
                      activeSection.questions.map((q, qIdx) => {
                        const Renderer = QUESTION_RENDERERS[q.question_type?.type_code === 'MCQ_SINGLE' ? 'radio' :
                          q.question_type?.type_code === 'MCQ_MULTI' ? 'checkbox' :
                            q.question_type?.type_code === 'LONG_TEXT' ? 'textarea' :
                              (q.question_type?.type_code === 'CODING' || q.question_type?.type_code === 'SQL_QUERY') ? 'editor' :
                                q.question_type?.type_code === 'ORDERING' ? 'dragdrop' : ''] || FallbackRenderer;

                        return (
                          <div key={q.paper_question_id} className={`bg-white border rounded-xl shadow-sm p-4 transition-all duration-200 ${q.status_tag === "correct" ? "border-emerald-250 shadow-emerald-500/[0.01]" :
                            q.status_tag === "wrong" ? "border-rose-200 shadow-rose-500/[0.01]" :
                              "border-gray-200 shadow-gray-500/[0.01]"
                            }`}>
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
                                  {q.question_type?.type_name}
                                </span>
                                {q.is_required === 1 && (
                                  <span className="px-1.5 py-0.5 bg-amber-50 border border-amber-150 text-[8px] font-bold text-amber-600 rounded uppercase tracking-wider">
                                    Required
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {/* Status badge */}
                                {q.status_tag === "correct" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-150">
                                    <Icon icon={Check} className="w-3 h-3" /> Correct
                                  </span>
                                ) : q.status_tag === "wrong" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-150">
                                    <Icon icon={X} className="w-3 h-3" /> Wrong
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-50 text-gray-500 border border-gray-200">
                                    Skipped
                                  </span>
                                )}

                                <span className="text-[11px] font-semibold text-gray-600">
                                  Marks: <span className="font-extrabold">{q.status_tag === "wrong" && Number(q.negative_marks) > 0
                                    ? `-${formatMarks(q.negative_marks)}`
                                    : formatMarks(q.obtained_marks)}</span> / {formatMarks(q.assigned_marks)}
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
                                  <Icon icon={AlertCircle} className="h-3.5 w-3.5 text-slate-450 flex-shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold text-slate-700 block uppercase tracking-wider text-[8px]">Instruction</span>
                                    {q.instruction_text}
                                  </div>
                                </div>
                              )}

                              {/* Question option / response renderer */}
                              <Renderer question={q} />

                              {/* Explanation */}
                              {q.answer_explanation && (
                                <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-lg text-xs text-slate-700 leading-relaxed mt-3">
                                  <span className="font-bold text-indigo-900 block uppercase tracking-wider text-[9px] mb-1">Answer Explanation</span>
                                  <div dangerouslySetInnerHTML={{ __html: normalizeImageUrls(q.answer_explanation) }} />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-405">
                  <p className="text-xs font-semibold">Select a section from the left side panel to start.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Layer>
      <ViolationDetailsLayer
        open={violationLayerOpen}
        onClose={() => {
          setViolationLayerOpen(false);
          setSelectedViolationRow(null);
        }}
        candidatePaper={selectedViolationRow}
        onClearSuccess={() => {
          col.fetchInitialData();
        }}
      />
      <CapturedImagesLayer
        open={capturesLayerOpen}
        onClose={() => {
          setCapturesLayerOpen(false);
          setSelectedCapturesRow(null);
        }}
        candidatePaper={selectedCapturesRow}
        onClearSuccess={() => {
          col.fetchInitialData();
        }}
      />
      <ParticipantsVisibilityDiagnosticsLayer
        open={diagnosticsOpen}
        onClose={() => {
          setDiagnosticsOpen(false);
          setDiagnosticsRow(null);
        }}
        candidatePaper={diagnosticsRow}
        onOpenEditSettings={(row) => {
          setDiagnosticsOpen(false);
          setDiagnosticsRow(null);
          setEditSettingsRow(row);
          setEditSettingsOpen(true);
        }}
      />
      <EditSettingsLayer
        open={editSettingsOpen}
        onClose={() => {
          setEditSettingsOpen(false);
          setEditSettingsRow(null);
        }}
        row={editSettingsRow}
        onUpdateSuccess={() => {
          col.fetchInitialData();
          showFlash("success", "Candidate paper settings updated successfully.");
        }}
      />
      <ExtendExamTimeLayer
        open={extendSettingsOpen}
        onClose={() => {
          setExtendSettingsOpen(false);
          setExtendSettingsRow(null);
        }}
        row={extendSettingsRow}
        onUpdateSuccess={() => {
          col.fetchInitialData();
          showFlash("success", "Candidate exam time extended successfully.");
        }}
      />
    </>
  );
}

function EditSettingsLayer({ open, onClose, row, onUpdateSuccess }) {
  const [statusOptions, setStatusOptions] = useState([]);
  const [formData, setFormData] = useState({
    candidate_date: "",
    candidate_start_time: "",
    candidate_end_time: "",
    status_id: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const timeOptions = getTimeOptions();

  const extractDatePart = (dateTimeStr) => {
    if (!dateTimeStr || dateTimeStr === "—") return "";
    const dt = new Date(dateTimeStr);
    if (isNaN(dt.getTime())) return "";
    const y = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${mo}-${d}`;
  };

  const extractTimePart = (dateTimeStr) => {
    if (!dateTimeStr || dateTimeStr === "—") return "";
    const dt = new Date(dateTimeStr);
    if (isNaN(dt.getTime())) return "";
    const h = String(dt.getHours()).padStart(2, "0");
    const m = String(dt.getMinutes()).padStart(2, "0");
    return `${h}:${m}:00`;
  };

  useEffect(() => {
    const fetchStatusOptions = async () => {
      try {
        const res = await callApi("/assessment-candidate-papers/status-options");
        if (res && res.success) {
          setStatusOptions(res.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch status options:", err);
      }
    };

    if (open) {
      fetchStatusOptions();
    }
  }, [open]);

  useEffect(() => {
    if (open && row) {
      const dateFromRow =
        extractDatePart(row.candidate_start_at) ||
        extractDatePart(row.candidate_end_at) ||
        extractDatePart(new Date().toISOString());

      setFormData({
        candidate_date: dateFromRow,
        candidate_start_time: extractTimePart(row.candidate_start_at),
        candidate_end_time: extractTimePart(row.candidate_end_at),
        status_id: row.candidate_paper_status_id != null ? String(row.candidate_paper_status_id) : ""
      });
      setError("");
    }
  }, [open, row]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!row) return;
    setError("");
    setLoading(true);
    try {
      if (formData.candidate_start_time && formData.candidate_end_time) {
        if (formData.candidate_start_time >= formData.candidate_end_time) {
          throw new Error("End Time must be after Start Time.");
        }
      }

      const res = await callApi(`/assessment-candidate-papers/${row.candidate_paper_id}`, {
        method: "PUT",
        body: {
          candidate_date: formData.candidate_date || null,
          candidate_start_time: formData.candidate_start_time || null,
          candidate_end_time: formData.candidate_end_time || null,
          status_id: formData.status_id || null
        }
      });

      if (res && res.success) {
        onUpdateSuccess?.();
        onClose();
      } else {
        setError(res.message || "Failed to update settings.");
      }
    } catch (e) {
      console.error(e);
      setError(e.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="Edit Candidate Paper Settings" widthClass="max-w-md" minWidth={400} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-1 min-h-0 py-2 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Candidate Name</label>
            <div className="py-2 px-3 bg-gray-55 border border-gray-200 rounded-md text-sm font-medium text-gray-700">
              {row?.candidate_name || "—"}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Paper Status</label>
            <SelectInput
              name="status_id"
              value={formData.status_id}
              onChange={handleChange}
              options={statusOptions}
              showAll={false}
              placeholder="Select Paper Status"
              autoSelectFirst={false}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">
              Allocated Date
            </label>
            <input
              type="date"
              name="candidate_date"
              value={formData.candidate_date}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Allocated Start Time</label>
              <SelectInput
                name="candidate_start_time"
                value={formData.candidate_start_time}
                onChange={handleChange}
                options={timeOptions}
                showAll={true}
                allLabel="None"
                placeholder="Select Start Time"
                autoSelectFirst={false}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Allocated End Time</label>
              <SelectInput
                name="candidate_end_time"
                value={formData.candidate_end_time}
                onChange={handleChange}
                options={timeOptions.map(opt => ({
                  ...opt,
                  disabled: formData.candidate_start_time ? opt.value <= formData.candidate_start_time : false
                }))}
                showAll={true}
                allLabel="None"
                placeholder="Select End Time"
                autoSelectFirst={false}
              />
            </div>
          </div>
        </div>

        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={loading}
          onSave={handleSave}
          onCancel={onClose}
          showSaveAndContinue={false}
          saveLabel="Save Settings"
          cancelLabel="Close"
        />
      </div>
    </Layer>
  );
}

function ExtendExamTimeLayer({ open, onClose, row, onUpdateSuccess }) {
  const [extendMinutes, setExtendMinutes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const extendTimeOptions = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map(m => ({
    value: String(m),
    label: `${m} minutes`
  }));

  useEffect(() => {
    if (open) {
      setExtendMinutes("");
      setError("");
      setSuccess("");
    }
  }, [open]);

  const handleSave = async () => {
    if (!row || !extendMinutes) return;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await callApi(`/assessment-candidate-papers/${row.candidate_paper_id}/extend-time`, {
        method: "POST",
        body: { extra_minutes: parseInt(extendMinutes) }
      });
      if (res && res.success) {
        setSuccess(`✓ ${extendMinutes} extra minute(s) granted successfully.`);
        onUpdateSuccess?.();
        setExtendMinutes("");
      } else {
        setError(res?.message || "Failed to extend time.");
      }
    } catch (e) {
      setError(e.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="⏱ Extend Candidate Exam Time" widthClass="max-w-md" minWidth={400} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-1 min-h-0 py-2 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-xs rounded-md">
              {success}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Candidate Name</label>
            <div className="py-2 px-3 bg-gray-55 border border-gray-200 rounded-md text-sm font-medium text-gray-700">
              {row?.candidate_name || "—"}
            </div>
          </div>

          {row?.extra_time_minutes > 0 && (
            <div className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md px-3 py-2">
              Currently extended by <strong>{row.extra_time_minutes} min(s)</strong>.
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-500 uppercase">Select Extra Minutes to Add</label>
            <SelectInput
              name="extend_minutes"
              value={extendMinutes}
              onChange={(e) => setExtendMinutes(e.target.value)}
              options={extendTimeOptions}
              showAll={true}
              allLabel="Select extra minutes"
              placeholder="Select extra minutes"
              autoSelectFirst={false}
            />
          </div>

          {row && (
            <div className="bg-gray-55 rounded-lg p-3.5 border border-gray-200 text-xs space-y-2.5 mt-2">
              <h4 className="font-semibold text-gray-750 border-b border-gray-200 pb-1.5 flex justify-between items-center">
                <span>Time Calculation Preview</span>
                <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">Live Projection</span>
              </h4>

              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-gray-600">
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Base Paper Minutes</span>
                  <span className="font-medium text-gray-800">{row.paper_duration_minutes || 60} minutes</span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Exam Window (Ceiling)</span>
                  <span className="font-medium text-gray-800">
                    {row.candidate_end_at && row.candidate_end_at !== "—" ? (
                      (() => {
                        const d = new Date(row.candidate_end_at);
                        return isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
                      })()
                    ) : "—"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Current DB Extra Time</span>
                  <span className="font-medium text-gray-800">{row.extra_time_minutes || 0} minutes</span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">New DB Extra Total</span>
                  <span className="font-semibold text-indigo-600">
                    {(row.extra_time_minutes || 0) + (Number(extendMinutes) || 0)} minutes
                  </span>
                </div>
              </div>

              {row.started_at && row.started_at !== "—" ? (
                <div className="pt-2 border-t border-dashed border-gray-200 mt-2">
                  <div className="mb-2 text-gray-600">
                    Candidate started at <strong className="text-gray-800">
                      {(() => {
                        const d = new Date(row.started_at);
                        return isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
                      })()}
                    </strong>.
                  </div>

                  <div className="bg-indigo-50/50 p-2.5 rounded border border-indigo-100/60 text-gray-700 space-y-1">
                    <div className="flex justify-between">
                      <span>Approximate Close Time:</span>
                      <strong className="text-indigo-800">
                        {(() => {
                          const startMs = new Date(row.started_at).getTime();
                          const baseDur = row.paper_duration_minutes || 60;
                          const currentEndMs = row.candidate_end_at && row.candidate_end_at !== "—" ? new Date(row.candidate_end_at).getTime() : null;
                          const totalExtra = (row.extra_time_minutes || 0) + (Number(extendMinutes) || 0);

                          let closeTime;
                          if (currentEndMs) {
                            const baseAllowedEndMs = Math.min(startMs + baseDur * 60 * 1000, currentEndMs);
                            closeTime = new Date(baseAllowedEndMs + totalExtra * 60 * 1000);
                          } else {
                            closeTime = new Date(startMs + (baseDur + totalExtra) * 60 * 1000);
                          }
                          return isNaN(closeTime.getTime()) ? "—" : closeTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
                        })()}
                      </strong>
                    </div>
                    {extendMinutes && (
                      <div className="text-[11px] text-gray-550 leading-relaxed pt-1">
                        {(() => {
                          const startMs = new Date(row.started_at).getTime();
                          const baseDur = row.paper_duration_minutes || 60;
                          const currentEndMs = row.candidate_end_at && row.candidate_end_at !== "—" ? new Date(row.candidate_end_at).getTime() : null;

                          if (currentEndMs) {
                            const naturalEndMs = startMs + baseDur * 60 * 1000;
                            if (naturalEndMs > currentEndMs) {
                              return `⚠️ Candidate was late. Base remaining time was capped by window ceiling. Adding extra time extends close time from the window ceiling.`;
                            }
                          }
                          return "✓ The new close time extends the exam paper limit successfully.";
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-dashed border-gray-200 mt-2 text-gray-500 italic">
                  Candidate has not started the exam paper yet. Timer will start and project close time when they enter.
                </div>
              )}
            </div>
          )}
        </div>

        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={loading}
          saveDisabled={!extendMinutes}
          onSave={handleSave}
          onCancel={onClose}
          showSaveAndContinue={false}
          saveLabel="Apply Extension"
          cancelLabel="Close"
        />
      </div>
    </Layer>
  );
}

function AssessmentCandidatePaperGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentCandidatePaperGridInner />;
}

function AssessmentCandidatePaperGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate_paper">
      <AssessmentCandidatePaperGridLoader />
    </EntityConfigProvider>
  );
}

function ParticipantsVisibilityDiagnosticsLayer({ open, onClose, candidatePaper, onOpenEditSettings }) {
  if (!open || !candidatePaper) return null;

  const candidateActive = candidatePaper.candidate_active_status === 1;
  const driveEligible = candidatePaper.drive_allow_exam_entry === 1;

  // Timeframe calculation
  const getDynamicStatusText = () => {
    if (candidatePaper.candidate_start_at === "—" || candidatePaper.candidate_end_at === "—" || !candidatePaper.candidate_start_at || !candidatePaper.candidate_end_at) {
      return { code: "NOT_SCHEDULED", label: "Not Scheduled", desc: "No date or timing has been set for this candidate's paper.", type: "warning" };
    }
    const now = new Date();
    const start = new Date(candidatePaper.candidate_start_at);
    const end = new Date(candidatePaper.candidate_end_at);
    if (start > now) {
      return { code: "SCHEDULED", label: "Scheduled (Future)", desc: "The exam starts in the future. Candidate cannot enter until the scheduled start time.", type: "info" };
    } else if (end < now) {
      return { code: "CLOSED", label: "Closed (Past)", desc: "The exam timeframe has passed. Candidate cannot access or submit answers.", type: "error" };
    } else {
      return { code: "LIVE", label: "Live Active", desc: "The exam is currently live and running for this candidate.", type: "success" };
    }
  };

  const timeStatus = getDynamicStatusText();

  // Paper attempt status check
  // Allowed statuses are NOT_STARTED, IN_PROGRESS
  const isAttemptAllowed = ["NOT_STARTED", "IN_PROGRESS"].includes(candidatePaper.candidate_paper_status_code);

  // Diagnostic checklist grouped by category
  const diagnosticGroups = [
    {
      category: "Account & Profile Status",
      items: [
        {
          title: "User Account Active",
          checked: candidateActive,
          successMsg: "Candidate user account is active.",
          errorMsg: "Candidate user account is inactive. The candidate cannot log in.",
          severity: candidateActive ? "success" : "error"
        }
      ]
    },
    {
      category: "Drive Registration & Eligibility",
      items: [
        {
          title: "Drive Eligibility Status",
          checked: driveEligible,
          successMsg: `Drive status is '${candidatePaper.drive_status_label}' (Eligible).`,
          errorMsg: `Drive status is '${candidatePaper.drive_status_label}' (Ineligible). Candidate cannot access the drive's papers.`,
          severity: driveEligible ? "success" : "error"
        }
      ]
    },
    {
      category: "Paper Timeline & Attempt Progress",
      items: [
        {
          title: "Allocated Time Window",
          checked: timeStatus.code === "LIVE",
          successMsg: "Live: Candidate is within their allocated testing timeframe.",
          errorMsg: `${timeStatus.label}: ${timeStatus.desc}`,
          severity: timeStatus.type,
          action: (
            <button
              type="button"
              onClick={() => onOpenEditSettings?.(candidatePaper)}
              className="text-xs font-bold px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-300 rounded text-gray-700 shadow-sm transition-colors cursor-pointer"
            >
              Adjust Allocated Time
            </button>
          )
        },
        {
          title: "Paper Attempt Status",
          checked: isAttemptAllowed,
          successMsg: `Attempt status is '${candidatePaper.status}' (NOT_STARTED or IN_PROGRESS).`,
          errorMsg: `Attempt status is '${candidatePaper.status}'. Entry is blocked.`,
          severity: isAttemptAllowed ? "success" : "error",
          action: (
            <button
              type="button"
              onClick={() => onOpenEditSettings?.(candidatePaper)}
              className="text-xs font-bold px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-300 rounded text-gray-700 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset/Change Status
            </button>
          )
        }
      ]
    }
  ];

  // Summary Verdict
  const getVerdict = () => {
    if (!candidateActive || !driveEligible || timeStatus.code !== "LIVE" || !isAttemptAllowed) {
      return {
        title: "Candidate is BLOCKED from entering the exam",
        desc: "One or more checklist items failed. The candidate will see a warning badge on their dashboard or receive a '403 Forbidden' error on entry.",
        colorClass: "bg-red-50 text-red-900 border-red-200",
        icon: XCircle,
        iconColor: "text-red-500",
      };
    }
    return {
      title: "Candidate is ALLOWED and ACCESSIBLE",
      desc: "All candidate checklist items passed! The candidate can log in, view the drive, and successfully launch this paper.",
      colorClass: "bg-green-50 text-green-900 border-green-200",
      icon: CheckCircle2,
      iconColor: "text-green-500",
    };
  };

  const verdict = getVerdict();

  const getSeverityStyles = (severity) => {
    switch (severity) {
      case "success":
        return {
          icon: CheckCircle2,
          iconColor: "text-green-500",
          textClass: "text-green-800",
          bgClass: "bg-green-50 border-green-100",
        };
      case "warning":
        return {
          icon: AlertTriangle,
          iconColor: "text-amber-500",
          textClass: "text-amber-800",
          bgClass: "bg-amber-50 border-amber-100",
        };
      case "error":
      default:
        return {
          icon: XCircle,
          iconColor: "text-red-500",
          textClass: "text-red-800",
          bgClass: "bg-red-50 border-red-100",
        };
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="Participants Visibility Diagnostics" widthClass="max-w-xl" minWidth={450}>
      <div className="space-y-5 p-1">
        {/* Candidate Info Card */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <table className="text-sm w-full text-slate-800">
            <tbody>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px] w-36">Candidate</td>
                <td className="text-gray-900 font-semibold pb-2 truncate max-w-xs">{candidatePaper.candidate_name}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Email</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.candidate_email}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Assessment/Drive</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.assessment}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Question Paper</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.paper}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Verdict Box */}
        <div className={`border rounded-lg p-4 flex gap-3 items-start ${verdict.colorClass}`}>
          <Icon icon={verdict.icon} className={`h-5 w-5 flex-shrink-0 mt-0.5 ${verdict.iconColor}`} />
          <div>
            <h4 className="text-sm font-bold">{verdict.title}</h4>
            <p className="text-xs mt-1 leading-relaxed opacity-90">{verdict.desc}</p>
          </div>
        </div>

        {/* Diagnostics list */}
        <div className="space-y-5">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Participants Diagnostics Checklist</label>
          <div className="space-y-5">
            {diagnosticGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold text-indigo-700 tracking-wider uppercase whitespace-nowrap bg-indigo-50/70 border border-indigo-100 px-2 py-0.5 rounded-md">
                    {group.category}
                  </span>
                  <div className="h-[1px] bg-gray-200 flex-1" />
                </div>

                <div className="space-y-3">
                  {group.items.map((diag, index) => {
                    const styles = getSeverityStyles(diag.severity);
                    return (
                      <div key={index} className={`flex items-start justify-between gap-3 p-3 rounded-lg border ${styles.bgClass}`}>
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <Icon icon={styles.icon} className={`h-5 w-5 flex-shrink-0 mt-0.5 ${styles.iconColor}`} />
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-gray-900 leading-tight">{diag.title}</h5>
                            <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                              {diag.checked ? diag.successMsg : diag.errorMsg}
                            </p>
                          </div>
                        </div>
                        {diag.action && (
                          <div className="flex-shrink-0">
                            {diag.action}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layer>
  );
}

function ViolationDetailsLayer({ open, onClose, candidatePaper, onClearSuccess }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [selectedSnapshot, setSelectedSnapshot] = useState(null);
  const { showFlash } = useFlash();

  const fetchLogs = async () => {
    if (!candidatePaper) return;
    setLoading(true);
    try {
      const res = await callApi(`/assessment-candidate-violation-summaries/logs?candidate_paper_id=${candidatePaper.candidate_paper_id}`);
      if (res && res.success) {
        setLogs(res.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch violation logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchLogs();
      setExpandedGroups({}); // Reset expansions when opening
    }
  }, [open, candidatePaper]);

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to delete all proctoring violations for this candidate? This will clear their violation logs and reset the count back to 0.")) {
      return;
    }
    setClearing(true);
    try {
      const res = await callApi(`/assessment-candidate-violation-summaries/clear/${candidatePaper.candidate_paper_id}`, {
        method: "DELETE"
      });
      if (res && res.success) {
        showFlash("success", "All violations cleared successfully.");
        onClearSuccess?.();
        onClose();
      } else {
        showFlash("error", res.message || "Failed to clear violations.");
      }
    } catch (err) {
      console.error(err);
      showFlash("error", "An error occurred while clearing violations.");
    } finally {
      setClearing(false);
    }
  };

  const toggleGroup = (typeId) => {
    setExpandedGroups(prev => ({
      ...prev,
      [typeId]: !prev[typeId]
    }));
  };

  if (!open || !candidatePaper) return null;

  // Group logs by violation type
  const groups = {};
  logs.forEach(log => {
    const typeId = log.violation_type_id || 'unknown';
    const typeName = log.violationType?.violation_name || log.violationType?.violation_code || "Unknown";
    const typeCode = log.violationType?.violation_code || "—";

    if (!groups[typeId]) {
      groups[typeId] = {
        violation_type_id: typeId,
        violation_name: typeName,
        violation_code: typeCode,
        items: []
      };
    }
    groups[typeId].items.push(log);
  });
  const groupedList = Object.values(groups);

  return (
    <Layer open={open} onClose={onClose} title="Candidate Proctoring Violation Details" widthClass="max-w-3xl" minWidth={600}>
      <div className="space-y-5 p-1">
        {/* Candidate Info Card */}
        <div className="bg-gray-55 border border-gray-200 rounded-lg p-4 flex justify-between items-start">
          <table className="text-sm w-full text-slate-800">
            <tbody>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px] w-36">Candidate</td>
                <td className="text-gray-900 font-semibold pb-2 truncate max-w-xs">{candidatePaper.candidate_name}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Email</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.candidate_email}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Assessment/Drive</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.assessment}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Total Violations</td>
                <td className="pb-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-red-100 text-red-800 border border-red-200">
                    {candidatePaper.violation_count} Violations
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Action button */}
          <Button
            variant="danger"
            size="sm"
            onClick={handleClearAll}
            disabled={clearing || loading}
            className="flex items-center gap-1.5 shadow-sm"
          >
            <Icon icon={Trash2} className="w-3.5 h-3.5" />
            {clearing ? "Clearing..." : "Clear All Violations"}
          </Button>
        </div>

        {/* Logs Table */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Violation History Log</label>
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-gray-500 border border-dashed border-gray-200 rounded-lg">
              No detailed violation logs found.
            </div>
          ) : (
            <div className="space-y-2.5">
              {groupedList.map(group => {
                const isExpanded = !!expandedGroups[group.violation_type_id];
                const count = group.items.length;

                return (
                  <div key={group.violation_type_id} className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm">
                    {/* Header bar click to toggle */}
                    <button
                      onClick={() => toggleGroup(group.violation_type_id)}
                      className="w-full flex items-center justify-between p-3.5 bg-gray-50/50 hover:bg-gray-50 transition-colors text-left border-b border-gray-100 cursor-pointer focus:outline-none"
                      type="button"
                    >
                      <div className="flex items-center gap-3">
                        <Icon icon={isExpanded ? ChevronDown : ChevronRight} className="w-4 h-4 text-gray-500" />
                        <span className="font-semibold text-sm text-slate-800">
                          {group.violation_name}
                        </span>
                        <span className="text-xs text-gray-400 font-mono">
                          ({group.violation_code})
                        </span>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 shadow-sm">
                        {count} {count === 1 ? 'Violation' : 'Violations'}
                      </span>
                    </button>

                    {/* Expandable Panel */}
                    {isExpanded && (
                      <div className="overflow-x-auto bg-slate-50/30">
                        <table className="min-w-full divide-y divide-gray-150 text-xs">
                          <thead className="bg-gray-50/80 text-gray-500 font-semibold text-[10px] uppercase tracking-wider">
                            <tr>
                              <th scope="col" className="px-4 py-2.5 text-left w-48">Logged At</th>
                              <th scope="col" className="px-4 py-2.5 text-left">Additional Details</th>
                              <th scope="col" className="px-4 py-2.5 text-right w-24">Proof</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 bg-white text-gray-700">
                            {group.items.map((log, index) => {
                              // Format Date
                              let formattedTime = "—";
                              if (log.created_at) {
                                const d = new Date(log.created_at);
                                if (!isNaN(d.getTime())) {
                                  formattedTime = d.toLocaleString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                    hour12: true
                                  });
                                }
                              }

                              return (
                                <tr key={log.candidate_violation_id || index} className="hover:bg-gray-55/30 transition-colors">
                                  <td className="px-4 py-2.5 text-gray-500 font-medium whitespace-nowrap">
                                    {formattedTime}
                                  </td>
                                  <td className="px-4 py-2.5 text-gray-650 max-w-lg truncate" title={formatViolationData(log.violation_data)}>
                                    {formatViolationData(log.violation_data)}
                                  </td>
                                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                    {log.violation_data?.image ? (
                                      <button
                                        onClick={() => setSelectedSnapshot(log.violation_data.image)}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2 py-0.5 rounded transition-all cursor-pointer"
                                      >
                                        View Snapshot
                                      </button>
                                    ) : (
                                      <span className="text-gray-400 font-medium">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Snapshot Proof Modal */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setSelectedSnapshot(null)}>
          <div className="relative max-w-lg w-full mx-4 bg-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-700" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Webcam Infraction Proof</span>
              <button onClick={() => setSelectedSnapshot(null)} className="text-slate-400 hover:text-white text-xs font-semibold cursor-pointer">Close</button>
            </div>
            <img src={selectedSnapshot} alt="Infraction Proof" className="w-full h-auto rounded-xl object-contain border border-slate-800 bg-black" />
          </div>
        </div>
      )}
    </Layer>
  );
}

function CapturedImagesLayer({ open, onClose, candidatePaper, onClearSuccess }) {
  const [captures, setCaptures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { showFlash } = useFlash();

  const fetchCaptures = async () => {
    if (!candidatePaper) return;
    setLoading(true);
    try {
      const res = await callApi(`/assessment-candidate-papers/candidate-paper/${candidatePaper.candidate_paper_id}/captures`);
      if (res && res.success) {
        setCaptures(res.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch captures:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchCaptures();
    }
  }, [open, candidatePaper]);

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to delete all captured images for this candidate? This will delete all capture records and remove the files from the storage.")) {
      return;
    }
    setClearing(true);
    try {
      const res = await callApi(`/assessment-candidate-papers/candidate-paper/${candidatePaper.candidate_paper_id}/captures`, {
        method: "DELETE"
      });
      if (res && res.success) {
        showFlash("success", "All captured images cleared successfully.");
        onClearSuccess?.();
        onClose();
      } else {
        showFlash("error", res.message || "Failed to clear captured images.");
      }
    } catch (err) {
      console.error(err);
      showFlash("error", "An error occurred while clearing captured images.");
    } finally {
      setClearing(false);
    }
  };

  if (!open || !candidatePaper) return null;

  return (
    <>
      <Layer open={open} onClose={onClose} title="Candidate Captured Photos" widthClass="max-w-4xl" minWidth={600}>
        <div className="space-y-5 p-1">
          {/* Candidate Info Card */}
          <div className="bg-gray-55 border border-gray-200 rounded-lg p-4 flex justify-between items-start">
            <table className="text-sm w-full text-slate-800">
              <tbody>
                <tr>
                  <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px] w-36">Candidate</td>
                  <td className="text-gray-900 font-semibold pb-2 truncate max-w-xs">{candidatePaper.candidate_name}</td>
                </tr>
                <tr>
                  <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Email</td>
                  <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.candidate_email}</td>
                </tr>
                <tr>
                  <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Assessment/Drive</td>
                  <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{candidatePaper.assessment}</td>
                </tr>
                <tr>
                  <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Captured Photos</td>
                  <td className="pb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {captures.length} Photos
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Action button */}
            <Button
              variant="danger"
              size="sm"
              onClick={handleClearAll}
              disabled={clearing || loading || captures.length === 0}
              className="flex items-center gap-1.5 shadow-sm"
            >
              <Icon icon={Trash2} className="w-3.5 h-3.5" />
              Clear All
            </Button>
          </div>

          {/* Captured Images Grid */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Captured Images Timeline (Ascending Order)</label>
            {loading ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : captures.length === 0 ? (
              <div className="text-center py-12 text-gray-500 border border-dashed border-gray-200 rounded-lg">
                No photo captures found for this candidate.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {captures.map((capture, index) => {
                  let formattedTime = "—";
                  if (capture.created_at) {
                    const d = new Date(capture.created_at);
                    if (!isNaN(d.getTime())) {
                      formattedTime = d.toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true
                      });
                    }
                  }

                  return (
                    <div key={capture.capture_id || index} className="group border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
                      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden flex items-center justify-center border-b border-gray-150">
                        {capture.url ? (
                          <img
                            src={capture.url}
                            alt={`Capture at ${formattedTime}`}
                            onClick={() => setSelectedImage(capture.url)}
                            className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <span className="text-xs text-gray-400 font-semibold">No Image URL</span>
                        )}
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-center bg-gray-55/50">
                        <span className="text-[10px] font-extrabold text-slate-705 text-center leading-tight">
                          {formattedTime}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Layer>

      {/* Snapshot Preview Modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 backdrop-blur-sm" onClick={() => setSelectedImage(null)}>
          <div className="relative max-w-2xl w-full mx-4 bg-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-700" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Candidate Photo Capture</span>
              <button onClick={() => setSelectedImage(null)} className="text-slate-400 hover:text-white text-xs font-semibold cursor-pointer">Close</button>
            </div>
            <img src={selectedImage} alt="Captured Photo Preview" className="w-full h-auto max-h-[75vh] rounded-xl object-contain border border-slate-800 bg-black mx-auto" />
          </div>
        </div>
      )}

      {clearing && <OverlayLoader message="Clearing captures..." />}
    </>
  );
}

function formatViolationData(data) {
  if (!data) return "—";
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const parts = [];
    for (const [key, val] of Object.entries(data)) {
      if (key === 'image') continue; // Skip raw base64 data image URL in text details
      if (val != null && val !== "") {
        const formattedKey = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        parts.push(`${formattedKey}: ${typeof val === 'object' ? JSON.stringify(val) : val}`);
      }
    }
    return parts.length > 0 ? parts.join(" | ") : "—";
  }
  return JSON.stringify(data);
}

export default AssessmentCandidatePaperGrid;
// touched to trigger vite watch reload 1
