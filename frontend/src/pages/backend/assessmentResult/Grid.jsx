import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAssessmentResult } from "@/hooks/backend/assessmentResult/useAssessmentResult";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import { callApi } from "@/lib/api";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import {
  Eye, CheckCircle2, XCircle, AlertCircle, Calendar, Clock, Award, FileText, Check, X,
  Code2, Database, BookOpen, User, Trash2, ChevronDown, ChevronRight
} from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Button from "@/components/backend/core/Button";
import Tooltip from "@/components/backend/core/Tooltip";
import OverlayLoader from "@/components/frontend/core/OverlayLoader";
import { renderInsertTables } from "@/utils/sqlParser.jsx";

// Format Percentile Rank cleanly
const formatPercentile = (val) => {
  if (val == null || val === "" || val === "—") return "—";
  const num = Number(val);
  if (isNaN(num)) return val;
  return parseFloat(num.toFixed(2)).toString();
};

const formatMarks = (val) => {
  if (val == null || val === "" || val === "—") return "—";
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
      {isSql && (
        <div className="flex flex-wrap gap-2.5 mb-2">
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
            config.order_matters 
              ? "bg-indigo-50 text-indigo-700 border-indigo-200" 
              : "bg-slate-50 text-slate-500 border-slate-200"
          }`}>
            <span>Strict Row Order Matching:</span>
            <span className="uppercase">{config.order_matters ? "Enabled" : "Disabled"}</span>
          </div>
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
            config.check_column_names 
              ? "bg-indigo-50 text-indigo-700 border-indigo-200" 
              : "bg-slate-50 text-slate-500 border-slate-200"
          }`}>
            <span>Check Column Names Matching:</span>
            <span className="uppercase">{config.check_column_names ? "Enabled" : "Disabled"}</span>
          </div>
        </div>
      )}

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
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[320px]">
                            {isSql ? (
                              renderInsertTables(config.schema_sql, tc.input_data) || <span className="italic text-slate-350">None</span>
                            ) : params.length > 0 ? (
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
                              tc.input_data || <span className="italic text-slate-350">None</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[140px]" title={isSql ? undefined : tc.expected_output}>
                            {isSql ? (
                              tc.expected_output ? formatSqlOutputToTable(tc.expected_output) : <span className="italic text-slate-350">None</span>
                            ) : (
                              tc.expected_output || <span className="italic text-slate-350">None</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[140px]" title={isSql ? undefined : tc.actual_output}>
                            {isSql ? (
                              tc.actual_output ? formatSqlOutputToTable(tc.actual_output) : (
                                tc.status !== "Accepted" && tc.status ? (
                                  <span className="text-rose-500 font-semibold">{tc.status}</span>
                                ) : (
                                  <span className="italic text-slate-350">None</span>
                                )
                              )
                            ) : (
                              tc.actual_output || (
                                tc.status !== "Accepted" && tc.status ? (
                                  <span className="text-rose-500 font-semibold">{tc.status}</span>
                                ) : (
                                  <span className="italic text-slate-350">None</span>
                                )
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
    case "status_id": {
      const val = row.result_status_label || row.status_label || (typeof row.status_id === "string" ? row.status_id : null);
      if (!val || val === "—") return "—";
      const bgcolor = row.result_status_bgcolor;
      const description = row.result_status_description;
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
    case "total_marks":
    case "obtained_marks":
    case "negative_marks":
    case "final_marks":
      return formatMarks(val);
    case "section_obtained_marks":
      return formatMarks(val);
    case "section_negative_marks":
      return formatMarks(val);
    case "section_total_marks":
      return formatMarks(val);
    case "section_easy_marks":
      return formatMarks(val);
    case "section_medium_marks":
      return formatMarks(val);
    case "section_hard_marks":
      return formatMarks(val);
    default:
      return val ?? "—";
  }
}

function AssessmentResultGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentResult({
    defaultSortBy: defaultSort?.field || "result_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  const [selectedResultId, setSelectedResultId] = useState(null);
  const [layerOpen, setLayerOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState(null);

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

    return () => {
      if (socket) {
        socket.off('connect', handleConnect);
      }
      disconnectSocket();
    };
  }, []);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!selectedResultId) return;
      try {
        setDetailLoading(true);
        const res = await callApi(`/assessment-results/${selectedResultId}`);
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
        showRowActions={true}
        fetchUrl={col.baseUrl}

        groupBy="candidate_paper_id"
        groupSpanColumns={[
          "candidate_paper_id",
          "candidate_name",
          "candidate_email",
          "assessment_id",
          "paper_id",
          "total_questions",
          "attempted_questions",
          "correct_answers",
          "wrong_answers",
          "skipped_questions",
          "total_marks",
          "final_marks",
          "obtained_marks",
          "negative_marks",
          "percentage",
          "percentile_rank",
          "final_result",
          "evaluated_at",
          "candidate_paper_status_id",
          "status_id"
        ]}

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

        renderCell={(columnCode, row) => renderCell(columnCode, row, col.collection?.show_archived_records)}
        renderRowActions={(row) => {
          const isNotEvaluated = !row.evaluated_at || row.evaluated_at === "—";
          return (
            <Tooltip label={isNotEvaluated ? "Evaluation Pending" : "View Details"} align="right">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (isNotEvaluated) return;
                  setSelectedResultId(row.candidate_paper_id);
                  setLayerOpen(true);
                }}
                disabled={isNotEvaluated}
                className={`p-1 rounded border transition-all duration-150 flex items-center justify-center ${
                  isNotEvaluated
                    ? "border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white"
                }`}
                type="button"
              >
                <Icon icon={Eye} size={14} />
              </button>
            </Tooltip>
          );
        }}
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
                {(() => {
                  const obtMarks = Number(detailData.result.obtained_marks || 0);
                  const negMarks = Number(detailData.result.negative_marks || 0);
                  const finalMarks = obtMarks - negMarks;
                  const totalMarks = detailData.result.total_marks;
                  const hasNegative = negMarks > 0;

                  return (
                    <div className="bg-white border border-gray-200 rounded-lg p-3.5 shadow-sm space-y-3">
                      {/* Header: Overall Status + PASS/FAIL Badge */}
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

                      {/* Row 1: Final Marks (Left) | Correct Marks & Negative Marks (Right) */}
                      <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-gray-100">
                        <div>
                          <span className="text-[11px] font-bold text-gray-400 uppercase block">Net Score</span>
                          <span className="text-base font-extrabold text-slate-800">
                            {formatMarks(finalMarks)} <span className="text-xs font-normal text-gray-500">/ {formatMarks(totalMarks)}</span>
                          </span>
                        </div>
                        <div>
                          <div className="text-xs">
                            <span className="text-[10px] font-bold text-gray-400 uppercase block">Correct Marks</span>
                            <span className="font-extrabold text-emerald-700 text-sm">{formatMarks(obtMarks)}</span>
                          </div>
                          {hasNegative ? (
                            <div className="text-xs mt-1">
                              <span className="text-[10px] font-bold text-gray-400 uppercase block">Negative Marks</span>
                              <span className="font-bold text-rose-600">-{formatMarks(negMarks)}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-gray-400 mt-1 italic">
                              No Negative Marks
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Percentage & Percentile */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                        <div>
                          <span className="text-[11px] font-bold text-gray-400 uppercase block">Percentage</span>
                          <span className="text-sm font-bold text-slate-800">
                            {detailData.result.percentage != null && detailData.result.percentage !== "—" ? `${detailData.result.percentage}%` : '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-gray-400 uppercase block">Percentile</span>
                          <span className="text-sm font-bold text-slate-800">{formatPercentile(detailData.result.percentile_rank)}</span>
                        </div>
                      </div>

                      {/* Row 3: Evaluated At (same format as grid) */}
                      <div className="pt-2 border-t border-gray-100">
                        <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">Evaluated At</span>
                        {(() => {
                          const val = detailData.result.evaluated_at;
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
                                <div className="flex items-center gap-3">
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
                          return <span className="text-xs font-medium text-gray-400">—</span>;
                        })()}
                      </div>
                    </div>
                  );
                })()}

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
    </>
  );
}





function AssessmentResultGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentResultGridInner />;
}

function AssessmentResultGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate_result">
      <AssessmentResultGridLoader />
    </EntityConfigProvider>
  );
}

export default AssessmentResultGrid;
// touched to trigger vite watch reload 1
