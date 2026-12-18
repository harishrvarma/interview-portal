import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, Code2 } from "lucide-react";
import { callApi } from "@/lib/api";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import { renderInsertTables } from "@/utils/sqlParser.jsx";

export default function ViewQuestionModal({ isOpen, onClose, encryptedId }) {
  const [loading, setLoading] = useState(true);
  const [questionData, setQuestionData] = useState(null);
  const [options, setOptions] = useState([]);
  const [error, setError] = useState(null);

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

  const formatOutputForDisplay = (val) => {
    if (val === null || val === undefined) return '';
    let str = String(val);
    const trimmed = str.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === 'object' && parsed !== null) {
          const cols = Array.isArray(parsed.columns) ? parsed.columns : (parsed.expected_result?.columns || []);
          const rws = Array.isArray(parsed.rows) ? parsed.rows : (Array.isArray(parsed) ? parsed : (parsed.expected_result?.rows || []));
          
          const lines = [];
          if (cols.length > 0) {
            lines.push(cols.join('|'));
          }
          rws.forEach(row => {
            if (Array.isArray(row)) {
              lines.push(row.map(cell => cell === null || cell === undefined ? '' : String(cell)).join('|'));
            } else {
              lines.push(String(row));
            }
          });
          if (lines.length > 0) {
            return lines.join('\n');
          }
        }
      } catch (e) {}
    }
    return str;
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
                  <th key={cIdx} className="p-2 font-bold text-slate-705 border-r border-slate-200 last:border-r-0">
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
                  <td key={cIdx} className="p-2 border-r border-slate-100 last:border-r-0 text-slate-705">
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
    if (!isOpen || !encryptedId) return;

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        const infoRes = await callApi(`/questions/${encryptedId}/tab/info`);
        if (infoRes.success && infoRes.data?.question) {
          const q = infoRes.data.question;
          if (q.questionType?.type_code === 'CODING' || q.questionType?.type_code === 'SQL_QUERY') {
            const codingRes = await callApi(`/questions/${encryptedId}/tab/coding`);
            if (codingRes.success) {
              setOptions([]);
              setQuestionData({
                ...q,
                test_cases: codingRes.data.testCases,
                answer_text: codingRes.data.answer_text,
                answer_language_label: codingRes.data.answer_language_label
              });
            } else {
              setQuestionData(q);
            }
          } else {
            setQuestionData(q);
            const optionsRes = await callApi(`/questions/${encryptedId}/tab/options`);
            if (optionsRes.success && optionsRes.data?.options) {
              setOptions(optionsRes.data.options);
            }
          }
        } else {
          throw new Error("Failed to fetch general info.");
        }
      } catch (err) {
        setError(err.message || "Failed to load question details.");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [isOpen, encryptedId]);

  return (
    <Layer
      open={isOpen}
      onClose={onClose}
      title="View Question"
      widthClass="max-w-5xl"
    >
      <div className="py-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Spinner />
            <span className="text-sm text-slate-500 mt-2 font-medium">Loading details...</span>
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 p-4 bg-red-50 text-red-700 border border-red-250 rounded-lg">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : (
          <div className="bg-white border border-gray-250 rounded-xl shadow-sm p-5 space-y-4">
            {/* Question Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5 mb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-gray-500 tracking-wider">
                  {questionData.question_code}
                </span>
                <span className="px-1.5 py-0.5 bg-gray-100 border border-gray-205 text-[9px] font-bold text-gray-600 rounded uppercase tracking-wider">
                  {questionData.questionType?.type_name || "—"}
                </span>
                {questionData.difficultyStatus?.display_label && (
                  <span className="px-1.5 py-0.5 bg-gray-55 border border-gray-200 text-[9px] font-bold text-gray-500 rounded uppercase tracking-wider">
                    {questionData.difficultyStatus.display_label}
                  </span>
                )}
                {questionData.status?.display_label && (
                  <span className="px-1.5 py-0.5 bg-blue-50 border border-blue-150 text-[9px] font-bold text-blue-700 rounded uppercase tracking-wider">
                    {questionData.status.display_label}
                  </span>
                )}
              </div>
            </div>

            {/* Categories & Tags Metadata Row */}
            {((questionData.categoryMaps && questionData.categoryMaps.length > 0) || 
              (questionData.tagMaps && questionData.tagMaps.length > 0)) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-500 pb-2 mb-1 border-b border-dashed border-slate-100">
                {questionData.categoryMaps && questionData.categoryMaps.length > 0 && (
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Categories:</span>
                    <span className="font-medium text-slate-700">
                      {questionData.categoryMaps.map(cm => cm.category?.category_name).filter(Boolean).join(", ") || "—"}
                    </span>
                  </div>
                )}
                {questionData.tagMaps && questionData.tagMaps.length > 0 && (
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider">Tags:</span>
                    <span className="font-medium text-slate-700">
                      {questionData.tagMaps.map(tm => tm.tag?.name).filter(Boolean).join(", ") || "—"}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Question Content */}
            <div className="space-y-4">
              <div
                className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed html-question-text"
                dangerouslySetInnerHTML={{ __html: normalizeImageUrls(questionData.question_text) }}
              />

              {questionData.instruction_text && (
                <div className="p-3 bg-slate-100/60 border border-gray-200/50 rounded-lg text-[11px] text-slate-500 font-medium flex gap-2">
                  <AlertCircle className="h-3.5 w-3.5 text-slate-455 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-700 block uppercase tracking-wider text-[8px] mb-0.5">Instruction</span>
                    {questionData.instruction_text}
                  </div>
                </div>
              )}

              {/* Options / Choices */}
              {options.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Options / Choices
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {options.map((opt, index) => {
                      const isCorrect = parseInt(opt.is_correct) === 1;
                      const label = String.fromCharCode(65 + index);

                      return (
                        <div
                          key={index}
                          className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition-all break-words ${
                            isCorrect
                              ? "border-green-300 bg-green-50/30 text-green-955 font-medium shadow-sm"
                              : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                          }`}
                        >
                          <div className={`mt-0.5 w-6 h-6 rounded flex items-center justify-center flex-shrink-0 border font-bold text-xs ${
                            isCorrect 
                              ? "bg-green-100 border-green-300 text-green-800" 
                              : "bg-gray-100 border-gray-200 text-gray-650"
                          }`}>
                            {label}
                          </div>
                          <div className="flex-1 min-w-0 pt-0.5 break-words">
                            <div 
                              className="leading-relaxed prose prose-slate max-w-none text-xs break-words" 
                              dangerouslySetInnerHTML={{ __html: normalizeImageUrls(opt.option_text) }} 
                            />
                          </div>
                          {isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 ml-2 mt-1" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Coding Question Reference Solution & Test Cases */}
              {questionData.questionType?.type_code === 'CODING' && (
                <div className="space-y-3 pt-2">
                  {questionData.answer_text && (
                    <div>
                      <div className="flex items-center bg-emerald-50/50 px-3 py-1.5 rounded-t-lg border border-emerald-200 border-b-0">
                        <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650" />
                          Reference Solution {questionData.answer_language_label ? `(${questionData.answer_language_label})` : ''}
                        </span>
                      </div>
                      <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
                        <code>{questionData.answer_text}</code>
                      </pre>
                    </div>
                  )}

                  {questionData.test_cases && questionData.test_cases.length > 0 && (() => {
                    const config = (() => {
                      if (!questionData.config_json) return {};
                      if (typeof questionData.config_json === 'string') {
                        try {
                          return JSON.parse(questionData.config_json);
                        } catch (e) {
                          return {};
                        }
                      }
                      return questionData.config_json;
                    })();
                    const params = config.arguments || config.parameters || [];
                    const returnType = config.return_type || "";
                    
                    return (
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                          Test Cases ({questionData.test_cases.length})
                        </span>
                        <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-semibold text-[10px] uppercase tracking-wider">
                                  <th className="px-3 py-2 font-bold w-12 text-center">#</th>
                                  <th className="px-3 py-2 font-bold w-20">Type</th>
                                  <th className="px-3 py-2 font-bold">Inputs</th>
                                  <th className="px-3 py-2 font-bold">
                                    Expected Output {returnType ? `(${returnType})` : ""}
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 font-medium">
                                {questionData.test_cases.map((tc, index) => {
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
              {questionData.questionType?.type_code === 'SQL_QUERY' && (() => {
                const config = (() => {
                  if (!questionData.config_json) return {};
                  if (typeof questionData.config_json === 'string') {
                    try {
                      return JSON.parse(questionData.config_json);
                    } catch (e) {
                      return {};
                    }
                  }
                  return questionData.config_json;
                })();

                return (
                  <div className="space-y-4 pt-2">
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

                    {questionData.answer_text && (
                      <div>
                        <div className="flex items-center bg-emerald-50/50 px-3 py-1.5 rounded-t-lg border border-emerald-200 border-b-0">
                          <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-650" />
                            Reference Solution SQL
                          </span>
                        </div>
                        <pre className="bg-slate-900 text-emerald-400 p-3.5 font-mono text-[11px] rounded-b-lg overflow-x-auto leading-relaxed shadow-inner max-h-[250px]">
                          <code>{questionData.answer_text}</code>
                        </pre>
                      </div>
                    )}

                    {questionData.test_cases && questionData.test_cases.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                          Test Cases ({questionData.test_cases.length})
                        </span>
                        <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm bg-white">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50 border-b border-gray-200 text-slate-600 font-semibold text-[10px] uppercase tracking-wider">
                                  <th className="px-3 py-2 font-bold w-12 text-center">#</th>
                                  <th className="px-3 py-2 font-bold w-20">Type</th>
                                  <th className="px-3 py-2 font-bold">Seed SQL (Input Data)</th>
                                  <th className="px-3 py-2 font-bold">Expected Output</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 font-medium">
                                {questionData.test_cases.map((tc, index) => (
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
                                    <td className="px-3 py-2 font-mono text-[10px] text-slate-600 max-w-[280px]">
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

              {/* Answer Explanation */}
              {questionData.answer_explanation && (
                <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-lg text-xs text-slate-700 leading-relaxed mt-3">
                  <span className="font-bold text-indigo-900 block uppercase tracking-wider text-[9px] mb-1">Answer Explanation</span>
                  <div dangerouslySetInnerHTML={{ __html: normalizeImageUrls(questionData.answer_explanation) }} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layer>
  );
}
