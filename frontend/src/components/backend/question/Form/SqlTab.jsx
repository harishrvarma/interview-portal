import React, { useState, useEffect } from "react";
import Field from "@/components/backend/core/form-elements/Field";
import FormActions from "@/components/backend/core/FormActions";
import Editor from "@monaco-editor/react";
import { Plus, Trash2, Edit2, Check, X, PlayCircle, ChevronDown, ChevronUp } from "lucide-react";
import { callApi } from "@/lib/api";

function parseSqlOutputToJson(stdoutText) {
  if (!stdoutText || !stdoutText.trim()) {
    return { columns: [], rows: [] };
  }
  const lines = stdoutText.trim().split(/\r?\n/).filter(line => line.length > 0);
  if (lines.length === 0) {
    return { columns: [], rows: [] };
  }
  const columns = lines[0].split('|').map(s => s.trim());
  const rows = lines.slice(1).map(line => {
    return line.split('|').map(cell => {
      const trimmed = cell.trim();
      if (trimmed === '' || trimmed.toUpperCase() === 'NULL') {
        return null;
      }
      if (/^-?\d+$/.test(trimmed)) {
        const num = parseInt(trimmed, 10);
        if (Number.isSafeInteger(num)) return num;
      }
      if (/^-?\d+\.\d+$/.test(trimmed)) {
        const num = parseFloat(trimmed);
        if (!isNaN(num)) return num;
      }
      return trimmed;
    });
  });
  return { columns, rows };
}

function formatOutputForDisplay(val) {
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
}

function normalizeExpectedSqlJson(expectedInput) {
  if (!expectedInput) return { columns: [], rows: [] };
  if (typeof expectedInput === 'object' && expectedInput !== null) {
    if (Array.isArray(expectedInput)) {
      return { columns: [], rows: expectedInput };
    }
    return {
      columns: Array.isArray(expectedInput.columns) ? expectedInput.columns : [],
      rows: Array.isArray(expectedInput.rows) ? expectedInput.rows : []
    };
  }
  if (typeof expectedInput === 'string') {
    const trimmed = expectedInput.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return normalizeExpectedSqlJson(parsed);
      } catch (e) {}
    }
    return parseSqlOutputToJson(trimmed);
  }
  return { columns: [], rows: [] };
}

function compareSqlJson(actualInput, expectedInput, configOptions = {}) {
  const actualJson = typeof actualInput === 'object' && actualInput !== null ? actualInput : parseSqlOutputToJson(actualInput);
  const expectedJson = normalizeExpectedSqlJson(expectedInput);

  const orderMatters = configOptions.order_matters !== undefined ? Boolean(configOptions.order_matters) : false;
  const checkColumnNames = configOptions.check_column_names !== undefined ? Boolean(configOptions.check_column_names) : false;
  const floatTolerance = typeof configOptions.float_tolerance === 'number' ? configOptions.float_tolerance : 1e-6;

  if (checkColumnNames && expectedJson.columns.length > 0) {
    if (actualJson.columns.length !== expectedJson.columns.length) {
      return false;
    }
    for (let c = 0; c < expectedJson.columns.length; c++) {
      const actCol = (actualJson.columns[c] || '').trim().toLowerCase();
      const expCol = (expectedJson.columns[c] || '').trim().toLowerCase();
      if (actCol !== expCol) {
        return false;
      }
    }
  }

  const actRows = actualJson.rows || [];
  const expRows = expectedJson.rows || [];

  if (actRows.length !== expRows.length) {
    return false;
  }

  const compareCells = (cellA, cellB) => {
    if (cellA === cellB) return true;

    const isNullA = cellA === null || cellA === undefined || ['null', '(null)', 'none', 'nil', ''].includes(String(cellA).toLowerCase());
    const isNullB = cellB === null || cellB === undefined || ['null', '(null)', 'none', 'nil', ''].includes(String(cellB).toLowerCase());
    if (isNullA && isNullB) return true;
    if (isNullA || isNullB) return false;

    const numA = Number(cellA);
    const numB = Number(cellB);
    if (!isNaN(numA) && !isNaN(numB)) {
      return Math.abs(numA - numB) <= floatTolerance;
    }

    return String(cellA).trim().toLowerCase() === String(cellB).trim().toLowerCase();
  };

  const compareRowVectors = (rowA, rowB) => {
    if (!Array.isArray(rowA) || !Array.isArray(rowB)) return false;
    if (rowA.length !== rowB.length) return false;
    for (let i = 0; i < rowA.length; i++) {
      if (!compareCells(rowA[i], rowB[i])) return false;
    }
    return true;
  };

  if (orderMatters) {
    for (let r = 0; r < actRows.length; r++) {
      if (!compareRowVectors(actRows[r], expRows[r])) {
        return false;
      }
    }
    return true;
  } else {
    const matchedIndices = new Set();
    for (let r = 0; r < expRows.length; r++) {
      const expRow = expRows[r];
      let foundMatch = false;

      for (let a = 0; a < actRows.length; a++) {
        if (!matchedIndices.has(a) && compareRowVectors(actRows[a], expRow)) {
          matchedIndices.add(a);
          foundMatch = true;
          break;
        }
      }

      if (!foundMatch) {
        return false;
      }
    }
    return true;
  }
}

export default function QuestionSqlTab({
  formData,
  formErrors = {},
  onChange,
  isCreate,
  isLayer = false,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false,
  saveDisabled = false,
  testCases = [],
  setTestCases,
  onTestPass,
  saveQuestionCoding,
  recordId
}) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [compilerUrl, setCompilerUrl] = useState("http://192.168.0.98:2358");
  const [compilerApiKey, setCompilerApiKey] = useState("");
  const [compilerExecutionTimeoutSec, setCompilerExecutionTimeoutSec] = useState("10");
  const [compilerMemoryLimitMb, setCompilerMemoryLimitMb] = useState("512");

  // Expand / collapse states for SQL fields (one-liner by default)
  const [isSchemaExpanded, setIsSchemaExpanded] = useState(false);
  const [isStarterExpanded, setIsStarterExpanded] = useState(false);
  const [isRefExpanded, setIsRefExpanded] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await callApi("/configs/compiler-settings");
        if (res?.success && res?.data) {
          if (res.data.api_url) setCompilerUrl(res.data.api_url);
          if (res.data.api_key) setCompilerApiKey(res.data.api_key);
          if (res.data.execution_timeout_sec) setCompilerExecutionTimeoutSec(res.data.execution_timeout_sec);
          if (res.data.memory_limit_mb) setCompilerMemoryLimitMb(res.data.memory_limit_mb);
        }
      } catch (err) {
        console.error("Failed to load compiler settings:", err);
      }
    };
    loadSettings();
  }, []);

  // Parse config_json or initialize
  const configJson = typeof formData.config_json === 'string'
    ? (() => { try { return JSON.parse(formData.config_json); } catch (e) { return {}; } })()
    : (formData.config_json || {});
  const schemaSql = configJson.schema_sql || "";
  const starterSql = configJson.starter_sql || "-- Write your SQL query here\n";

  // Auto-expand fields if existing data is loaded
  useEffect(() => {
    if (schemaSql && schemaSql.trim()) {
      setIsSchemaExpanded(true);
    }
    const cleanStarter = (starterSql || "").trim();
    if (cleanStarter && cleanStarter !== "-- Write your SQL query here") {
      setIsStarterExpanded(true);
    }
    if (formData.answer_text && formData.answer_text.trim()) {
      setIsRefExpanded(true);
    }
  }, [schemaSql, starterSql, formData.answer_text]);

  // State for single testcase editor (add/edit mode)
  const [showTcForm, setShowTcForm] = useState(false);
  const [tcIndex, setTcIndex] = useState(null);
  const [tcInputData, setTcInputData] = useState("");
  const [tcExpectedOutput, setTcExpectedOutput] = useState("");
  const [tcIsHidden, setTcIsHidden] = useState(false);
  const [generatingOutput, setGeneratingOutput] = useState(false);

  // Testing reference solution state
  const [selectedResultCaseIdx, setSelectedResultCaseIdx] = useState(0);
  const [testingCode, setTestingCode] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const hasRefSolution = Boolean(formData.answer_text && formData.answer_text.trim());
  const hasTestCases = Boolean(testCases && testCases.length > 0);
  const showCompileAndRun = hasTestCases && hasRefSolution;

  const updateConfigJson = (updated) => {
    onChange({
      target: {
        name: "config_json",
        value: updated
      }
    });
  };

  const handleSchemaChange = (val) => {
    updateConfigJson({
      ...configJson,
      schema_sql: val
    });
  };

  const handleStarterChange = (val) => {
    updateConfigJson({
      ...configJson,
      starter_sql: val
    });
  };

  const handleReferenceChange = (val) => {
    onChange({
      target: {
        name: "answer_text",
        value: val
      }
    });
  };

  // Open form for adding a new testcase
  const handleAddTestCase = () => {
    setTcIndex(null);
    setTcInputData("");
    setTcExpectedOutput("");
    setTcIsHidden(false);
    setShowTcForm(true);
  };

  // Open form for editing a testcase
  const handleEditTestCase = (idx) => {
    const tc = testCases[idx];
    setTcIndex(idx);
    setTcInputData(tc.input_data || "");
    setTcExpectedOutput(formatOutputForDisplay(tc.expected_output || ""));
    setTcIsHidden(Number(tc.is_hidden) === 1);
    setShowTcForm(true);
  };

  // Delete test case
  const handleDeleteTestCase = (idx) => {
    if (confirm("Are you sure you want to delete this test case?")) {
      const next = [...testCases];
      next.splice(idx, 1);
      const updatedNext = next.map((t, i) => ({ ...t, position: i + 1 }));
      setTestCases(updatedNext);
      if (recordId && saveQuestionCoding) {
        saveQuestionCoding(null, recordId, updatedNext);
      }
    }
  };

  // Auto-populate / Generate Expected Output using reference solution
  const handleGenerateExpectedOutput = async () => {
    const code = formData.answer_text;
    if (!code || !code.trim()) {
      return;
    }

    setGeneratingOutput(true);
    try {
      const wrapped = `.headers on\n.mode list\n.separator "|"\n\n${schemaSql}\n\n${tcInputData}\n\n${code}`;
      const headers = { 'Content-Type': 'application/json' };
      if (compilerApiKey) {
        headers['X-Auth-Token'] = compilerApiKey;
      }
      
      const response = await fetch(`${compilerUrl}/submissions?base64_encoded=false&wait=true`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          source_code: wrapped,
          language_id: 82, // SQLite 3.27.2
          stdin: "",
          cpu_time_limit: parseFloat(compilerExecutionTimeoutSec) || 10,
          memory_limit: parseFloat(compilerMemoryLimitMb) ? parseFloat(compilerMemoryLimitMb) * 1000 : 512 * 1000
        })
      });

      if (!response.ok) {
        throw new Error(`Compiler returned status ${response.status}`);
      }

      const result = await response.json();
      if (result.status?.id === 3) {
        setTcExpectedOutput(formatOutputForDisplay(result.stdout || ""));
      } else {
        alert(`Error executing query: ${result.stderr || result.compile_output || result.status?.description || "Failed"}`);
      }
    } catch (err) {
      console.error(err);
      alert(`Request failed: ${err.message}`);
    } finally {
      setGeneratingOutput(false);
    }
  };

  // Save the testcase from form to list & persist
  const handleSaveTestCase = () => {
    if (!tcExpectedOutput || !tcExpectedOutput.trim()) {
      alert("Expected output is required.");
      return;
    }

    let outputToStore = tcExpectedOutput.trim();
    if (!outputToStore.startsWith('{') && !outputToStore.startsWith('[')) {
      const parsedJson = parseSqlOutputToJson(outputToStore);
      outputToStore = JSON.stringify(parsedJson);
    }

    const newTc = {
      input_data: tcInputData,
      expected_output: outputToStore,
      is_hidden: tcIsHidden ? 1 : 0,
      position: tcIndex !== null ? testCases[tcIndex].position : testCases.length + 1
    };

    if (tcIndex !== null && testCases[tcIndex]?.test_case_id) {
      newTc.test_case_id = testCases[tcIndex].test_case_id;
    }

    const next = [...testCases];
    if (tcIndex !== null) {
      next[tcIndex] = { ...next[tcIndex], ...newTc };
    } else {
      next.push(newTc);
    }

    setTestCases(next);
    setShowTcForm(false);

    if (recordId && saveQuestionCoding) {
      saveQuestionCoding(null, recordId, next);
    }
  };

  // Run all test cases
  const handleRunTests = async () => {
    const code = formData.answer_text;
    if (!code || !code.trim()) {
      alert("Please enter a reference solution first.");
      return;
    }

    if (testCases.length === 0) {
      alert("Please add at least one test case before running tests.");
      return;
    }

    setTestingCode(true);
    setTestResult(null);

    try {
      const cpuTimeLimit = parseFloat(compilerExecutionTimeoutSec) || 10;
      const memoryLimit = parseFloat(compilerMemoryLimitMb) ? parseFloat(compilerMemoryLimitMb) * 1000 : 512 * 1000;

      const promises = testCases.map(async (tc, idx) => {
        try {
          const wrapped = `.headers on\n.mode list\n.separator "|"\n\n${schemaSql}\n\n${tc.input_data || ""}\n\n${code}`;
          const headers = { 'Content-Type': 'application/json' };
          if (compilerApiKey) {
            headers['X-Auth-Token'] = compilerApiKey;
          }

          const response = await fetch(`${compilerUrl}/submissions?base64_encoded=false&wait=true`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              source_code: wrapped,
              language_id: 82,
              stdin: "",
              cpu_time_limit: cpuTimeLimit,
              memory_limit: memoryLimit
            })
          });

          if (!response.ok) {
            throw new Error(`Compiler status ${response.status}`);
          }

          const result = await response.json();
          const configOptions = {
            order_matters: Boolean(configJson.order_matters),
            check_column_names: Boolean(configJson.check_column_names),
            float_tolerance: typeof configJson.float_tolerance === 'number' ? configJson.float_tolerance : 1e-6
          };
          const passed = result.status?.id === 3 && compareSqlJson(result.stdout || '', tc.expected_output, configOptions);

          return {
            index: idx,
            passed,
            stdin: tc.input_data,
            expected: formatOutputForDisplay(tc.expected_output),
            stdout: formatOutputForDisplay(result.stdout),
            stderr: result.stderr,
            compile_output: result.compile_output,
            status: result.status?.description || "Failed"
          };
        } catch (err) {
          return {
            index: idx,
            passed: false,
            stdin: tc.input_data,
            expected: formatOutputForDisplay(tc.expected_output),
            stderr: err.message || "Failed to execute solution code",
            status: "Error"
          };
        }
      });

      const results = await Promise.all(promises);
      const allPassed = results.every(r => r.passed);

      setTestResult({
        passed: allPassed,
        cases: results
      });

      const firstFailedIdx = results.findIndex(r => !r.passed);
      setSelectedResultCaseIdx(firstFailedIdx !== -1 ? firstFailedIdx : 0);

      if (allPassed && onTestPass) {
        onTestPass(code, configJson, "sql", testCases);
      }
    } catch (err) {
      console.error(err);
      setTestResult({
        passed: false,
        error: err.message || "Failed to execute tests"
      });
    } finally {
      setTestingCode(false);
    }
  };

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-4 pb-6 min-h-0" : "space-y-4"}>
        
        {/* 1. Schema SQL (DDL) - One-liner field by default, required */}
        <div className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
          <div
            onClick={() => setIsSchemaExpanded(!isSchemaExpanded)}
            className="px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer flex items-center justify-between transition-colors select-none"
          >
            <div className="flex items-center gap-1 font-semibold text-sm text-gray-800">
              <span>Schema SQL (DDL)</span>
              <span className="text-red-500 font-bold">*</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600">
              <span>{isSchemaExpanded ? "Collapse" : "Expand"}</span>
              {isSchemaExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
          {isSchemaExpanded && (
            <div className="p-4 bg-gray-50 border-t border-gray-200 h-[260px]">
              <div className="h-full border border-gray-300 rounded overflow-hidden bg-white">
                <Editor
                  height="100%"
                  language="sql"
                  theme="vs-light"
                  value={schemaSql}
                  onChange={handleSchemaChange}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                    padding: { top: 8, bottom: 8 },
                    wordWrap: "on",
                    scrollbar: {
                      vertical: 'auto',
                      horizontal: 'hidden',
                      handleMouseWheel: true,
                      alwaysConsumeMouseWheel: false,
                    },
                    alwaysConsumeMouseWheel: false,
                    mouseWheelScrollSensitivity: 1,
                  }}
                />
              </div>
            </div>
          )}
          {formErrors?.schema_sql && (
            <div className="px-4 pb-2.5 pt-1 text-xs text-red-600 font-medium bg-gray-50 border-t border-red-100">
              {formErrors.schema_sql}
            </div>
          )}
        </div>

        {/* 2. Starter Template SQL (Optional) - One-liner field by default */}
        <div className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
          <div
            onClick={() => setIsStarterExpanded(!isStarterExpanded)}
            className="px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer flex items-center justify-between transition-colors select-none"
          >
            <div className="font-semibold text-sm text-gray-800">
              Starter Template SQL (Optional)
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600">
              <span>{isStarterExpanded ? "Collapse" : "Expand"}</span>
              {isStarterExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
          {isStarterExpanded && (
            <div className="p-4 bg-gray-50 border-t border-gray-200 h-[260px]">
              <div className="h-full border border-gray-300 rounded overflow-hidden bg-white">
                <Editor
                  height="100%"
                  language="sql"
                  theme="vs-light"
                  value={starterSql}
                  onChange={handleStarterChange}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                    padding: { top: 8, bottom: 8 },
                    wordWrap: "on",
                    scrollbar: {
                      vertical: 'auto',
                      horizontal: 'hidden',
                      handleMouseWheel: true,
                      alwaysConsumeMouseWheel: false,
                    },
                    alwaysConsumeMouseWheel: false,
                    mouseWheelScrollSensitivity: 1,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* 3. Reference Solution SQL (Optional) - One-liner field by default */}
        <div className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
          <div
            onClick={() => setIsRefExpanded(!isRefExpanded)}
            className="px-4 py-3 bg-gray-50 hover:bg-gray-100 cursor-pointer flex items-center justify-between transition-colors select-none"
          >
            <div className="font-semibold text-sm text-gray-800">
              Reference Solution SQL (Optional)
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-600">
              <span>{isRefExpanded ? "Collapse" : "Expand"}</span>
              {isRefExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>
          {isRefExpanded && (
            <div className="p-4 bg-gray-50 border-t border-gray-200 h-[280px]">
              <div className="h-full border border-gray-300 rounded overflow-hidden bg-white">
                <Editor
                  height="100%"
                  language="sql"
                  theme="vs-light"
                  value={formData.answer_text || ""}
                  onChange={handleReferenceChange}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                    padding: { top: 8, bottom: 8 },
                    wordWrap: "on",
                    scrollbar: {
                      vertical: 'auto',
                      horizontal: 'hidden',
                      handleMouseWheel: true,
                      alwaysConsumeMouseWheel: false,
                    },
                    alwaysConsumeMouseWheel: false,
                    mouseWheelScrollSensitivity: 1,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* 3.5 Evaluation & Comparison Settings */}
        <div className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Evaluation & Comparison Settings</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(configJson.order_matters)}
                onChange={(e) => updateConfigJson({ ...configJson, order_matters: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Strict Row Order Matching (<code className="bg-gray-100 px-1 py-0.5 rounded text-indigo-700">order_matters</code>)</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(configJson.check_column_names)}
                onChange={(e) => updateConfigJson({ ...configJson, check_column_names: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Check Column Names Matching (<code className="bg-gray-100 px-1 py-0.5 rounded text-indigo-700">check_column_names</code>)</span>
            </label>
          </div>
        </div>

        {/* 4. Test Cases List */}
        <div className="border border-gray-200 rounded-lg p-6 bg-white shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Test Cases</h3>
            <button
              type="button"
              onClick={handleAddTestCase}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Test Case
            </button>
          </div>

          {testCases.length === 0 ? (
            <div className="text-center py-8 text-gray-500 border border-dashed border-gray-200 rounded-lg">
              No test cases defined yet. Add at least one visible and one hidden testcase.
            </div>
          ) : (
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Position</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Seed SQL</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Expected Output</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">Visibility</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {testCases.map((tc, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">#{Math.round(Number(tc.position || idx + 1))}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 font-mono max-w-[200px] truncate">{tc.input_data || "--"}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 font-mono max-w-[200px] truncate">{formatOutputForDisplay(tc.expected_output)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                        {Number(tc.is_hidden) === 1 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Hidden</span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Visible</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                        <button
                          type="button"
                          onClick={() => handleEditTestCase(idx)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          <Edit2 className="w-4 h-4 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTestCase(idx)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 5. Testcase Add/Edit Modal/Overlay Form */}
        {showTcForm && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-40 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h4 className="text-lg font-bold text-gray-900">{tcIndex !== null ? "Edit Test Case" : "Add Test Case"}</h4>
                <button type="button" onClick={() => setShowTcForm(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Seed SQL / Input Data (DML INSERTs)</label>
                  <div className="h-44 border border-gray-300 rounded-lg overflow-hidden bg-white">
                    <Editor
                      height="100%"
                      language="sql"
                      theme="vs-light"
                      value={tcInputData}
                      onChange={(val) => setTcInputData(val || "")}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 13,
                        scrollBeyondLastLine: false,
                        padding: { top: 8, bottom: 8 },
                        wordWrap: "on",
                        scrollbar: {
                          vertical: 'auto',
                          horizontal: 'hidden',
                          handleMouseWheel: true,
                          alwaysConsumeMouseWheel: false,
                        },
                        alwaysConsumeMouseWheel: false,
                        mouseWheelScrollSensitivity: 1,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-semibold text-gray-700 font-sans">Expected Output</label>
                    <button
                      type="button"
                      onClick={handleGenerateExpectedOutput}
                      disabled={generatingOutput || !hasRefSolution}
                      title={!hasRefSolution ? "Please enter a reference solution first." : ""}
                      className={`px-3 py-1 text-white rounded text-xs font-semibold shrink-0 transition-colors flex items-center gap-1.5 shadow-sm ${
                        !hasRefSolution || generatingOutput
                          ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                          : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 duration-100"
                      }`}
                    >
                      {generatingOutput ? "Running..." : "Auto-populate"}
                    </button>
                  </div>
                  <textarea
                    className="w-full h-24 p-3 font-mono text-sm border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Output of your query (automatically populated or custom)"
                    value={tcExpectedOutput}
                    onChange={(e) => setTcExpectedOutput(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="tc_hidden"
                    checked={tcIsHidden}
                    onChange={(e) => setTcIsHidden(e.target.checked)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 h-4 h-4"
                  />
                  <label htmlFor="tc_hidden" className="text-sm text-gray-700 font-medium">Is Hidden (Used for grading, not visible to candidate)</label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTcForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTestCase}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-medium shadow-sm"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. Compile & Run Runner - Only shown when test cases exist & reference solution is non-empty */}
        {showCompileAndRun && (
          <div className="border border-gray-200 rounded-lg p-6 bg-white shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-md font-bold text-gray-900">Compile & Run</h4>
                <p className="text-xs text-gray-500">Run the reference solution code against all defined test cases to verify accuracy.</p>
              </div>
              <button
                type="button"
                onClick={handleRunTests}
                disabled={testingCode}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-md text-sm font-semibold shadow-sm transition-colors"
              >
                <PlayCircle className="w-4 h-4" />
                {testingCode ? "Running tests..." : "Run Test"}
              </button>
            </div>

            {testResult && (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                {testResult.error ? (
                  <div className="bg-red-50 text-red-700 p-4 text-sm font-medium">{testResult.error}</div>
                ) : (
                  <div className="flex flex-col md:flex-row h-[320px] divide-y md:divide-y-0 md:divide-x divide-gray-200 bg-gray-50">
                    {/* Case selector pane */}
                    <div className="w-full md:w-[220px] shrink-0 overflow-y-auto bg-white p-3 space-y-1.5">
                      {testResult.cases.map((c, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSelectedResultCaseIdx(i)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                            selectedResultCaseIdx === i ? "bg-indigo-50 text-indigo-700" : "text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <span>Case #{i + 1}</span>
                          {c.passed ? (
                            <span className="text-green-600 text-xs font-semibold">Passed</span>
                          ) : (
                            <span className="text-red-600 text-xs font-semibold">Failed</span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Selected result details */}
                    <div className="flex-1 p-5 overflow-y-auto space-y-4 font-mono text-sm">
                      {testResult.cases[selectedResultCaseIdx] && (() => {
                        const c = testResult.cases[selectedResultCaseIdx];
                        return (
                          <>
                            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                              <span className="font-semibold font-sans text-gray-700">Test Case #{selectedResultCaseIdx + 1} Status</span>
                              <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${c.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                                {c.status || "Failed"}
                              </span>
                            </div>

                            <div>
                              <div className="text-gray-500 text-xs font-sans font-semibold mb-1">Seed SQL:</div>
                              <pre className="p-2.5 bg-gray-100 rounded text-gray-700 overflow-x-auto max-h-[80px]">{c.stdin || "--"}</pre>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <div className="text-gray-500 text-xs font-sans font-semibold mb-1">Expected Output:</div>
                                <pre className="p-2.5 bg-gray-100 rounded text-gray-700 overflow-x-auto max-h-[120px]">{c.expected || ""}</pre>
                              </div>
                              <div>
                                <div className="text-gray-500 text-xs font-sans font-semibold mb-1">Actual Output:</div>
                                <pre className={`p-2.5 rounded overflow-x-auto max-h-[120px] ${c.passed ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
                                  {c.stdout || c.stderr || c.compile_output || ""}
                                </pre>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {isLayer && (
        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={submitting}
          onCancel={onCancel}
          showSaveAndContinue={true}
          saveLabel="Save"
          saveDisabled={saveDisabled}
          onSave={onSave}
          onSaveAndContinue={onSaveAndContinue}
        />
      )}
    </div>
  );
}
