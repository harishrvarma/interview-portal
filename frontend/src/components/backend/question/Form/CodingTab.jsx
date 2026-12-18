import React, { useState, useEffect } from "react";
import Field from "@/components/backend/core/form-elements/Field";
import FormActions from "@/components/backend/core/FormActions";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import Editor from "@monaco-editor/react";
import { Plus, Trash2, Edit2, Check, Eye, EyeOff, X, Play, PlayCircle, Code, GripVertical } from "lucide-react";
import { generateBoilerplate, wrapCode } from "@/utils/codeRunner";
import { callApi } from "@/lib/api";

const TYPE_REPRESENTATIONS = {
  integer: "e.g., 42",
  string: 'e.g., hello (quotes not required unless part of string)',
  float: "e.g., 3.14",
  boolean: "e.g., true or false"
};

const GENERALIZED_TYPES = [
  "integer",
  "float",
  "string",
  "boolean"
];

const validateDataType = (value, type, label) => {
  const val = (value || "").trim();
  if (val === "") {
    if (type === "string") {
      return null;
    }
    return `${label} cannot be empty.`;
  }
  if (type === "integer") {
    if (!/^-?\d+$/.test(val)) {
      return `${label} must be a valid integer (e.g., 42, -5).`;
    }
  } else if (type === "float") {
    if (!/^-?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(val)) {
      return `${label} must be a valid float (e.g., 3.14, -0.5).`;
    }
  } else if (type === "boolean") {
    const lower = val.toLowerCase();
    if (lower !== "true" && lower !== "false") {
      return `${label} must be 'true' or 'false'.`;
    }
  }
  return null;
};

const compareOutputs = (actual, expected, returnType) => {
  const actualTrimmed = (actual || "").trim();
  const expectedTrimmed = (expected || "").trim();
  if (returnType === "float") {
    const actualFloat = parseFloat(actualTrimmed);
    const expectedFloat = parseFloat(expectedTrimmed);
    if (!isNaN(actualFloat) && !isNaN(expectedFloat)) {
      return Math.abs(actualFloat - expectedFloat) < 1e-6;
    }
  }
  if (returnType === "boolean") {
    return actualTrimmed.toLowerCase() === expectedTrimmed.toLowerCase();
  }
  return actualTrimmed === expectedTrimmed;
};

export default function QuestionCodingTab({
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
  codingLanguageOptions = [],
  onTestPass
}) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [compilerUrl, setCompilerUrl] = useState("http://192.168.0.98:2358");
  const [compilerApiKey, setCompilerApiKey] = useState("");
  const [compilerExecutionTimeoutSec, setCompilerExecutionTimeoutSec] = useState("10");
  const [compilerMemoryLimitMb, setCompilerMemoryLimitMb] = useState("512");

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await callApi("/configs/compiler-settings");
        if (res?.success && res?.data) {
          if (res.data.api_url) {
            setCompilerUrl(res.data.api_url);
          }
          if (res.data.api_key) {
            setCompilerApiKey(res.data.api_key);
          }
          if (res.data.execution_timeout_sec) {
            setCompilerExecutionTimeoutSec(res.data.execution_timeout_sec);
          }
          if (res.data.memory_limit_mb) {
            setCompilerMemoryLimitMb(res.data.memory_limit_mb);
          }
        }
      } catch (err) {
        console.error("Failed to load compiler settings:", err);
      }
    };
    loadSettings();
  }, []);

  // Grid argument editing states
  const [editingArgIndex, setEditingArgIndex] = useState(null);
  const [editArgName, setEditArgName] = useState("");
  const [editArgType, setEditArgType] = useState("integer");

  // Drag and Drop state
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Dynamic testcase inputs state
  const [argumentValues, setArgumentValues] = useState({});
  const [expectedOutput, setExpectedOutput] = useState("");
  const [isHidden, setIsHidden] = useState(false);

  // Testing solution states
  const [selectedResultCaseIdx, setSelectedResultCaseIdx] = useState(0);
  const [testingCode, setTestingCode] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Boilerplate starter selection (also serves as Test Language)
  const [boilerplateLang, setBoilerplateLang] = useState("");
  const [copied, setCopied] = useState(false);

  const configJson = formData.config_json || { function_name: "solve", arguments: [], return_type: "integer" };
  const configArguments = configJson.arguments || configJson.parameters || [];

  const [localFunctionName, setLocalFunctionName] = useState("");

  // Sync local function name state
  useEffect(() => {
    setLocalFunctionName(configJson.function_name || "solve");
  }, [configJson.function_name]);

  // Set default function_name to 'solve' in question config_json when tab is loaded
  useEffect(() => {
    if (!configJson.function_name) {
      updateConfigJson({
        ...configJson,
        function_name: "solve"
      });
    }
  }, []);

  // Default selected languages ['c', 'c++', 'PHP', 'Python', 'JavaScript'] if nothing from DB
  useEffect(() => {
    if (codingLanguageOptions.length > 0) {
      const activeCodes = formData.execution_environments || [];
      if (activeCodes.length === 0) {
        const defaultOpts = codingLanguageOptions.filter(opt => {
          const codeLower = (opt.code || "").toLowerCase();
          const labelLower = (opt.label || "").toLowerCase();
          return (
            // C
            (codeLower === 'c' || codeLower.startsWith('c_gcc') || (labelLower.startsWith('c ') && !labelLower.startsWith('c++'))) ||
            // C++
            (codeLower === 'cpp' || codeLower.startsWith('cpp_gcc') || labelLower.startsWith('c++')) ||
            // PHP
            (codeLower === 'php' || labelLower.startsWith('php')) ||
            // Python
            (codeLower === 'python3' || codeLower.startsWith('python') || labelLower.startsWith('python')) ||
            // JavaScript
            (codeLower === 'javascript' || labelLower.startsWith('javascript'))
          );
        });
        const defaultCodes = defaultOpts.map(opt => opt.value);
        if (defaultCodes.length > 0) {
          handleSupportedLanguagesChange(defaultCodes);
        }
      }
    }
  }, [codingLanguageOptions, formData.execution_environments]);

  // Sync boilerplateLang with configJson.answer_language
  useEffect(() => {
    if (codingLanguageOptions.length > 0) {
      const activeCodes = formData.execution_environments || [];
      const isAnswerLangActive = configJson.answer_language && activeCodes.includes(configJson.answer_language);

      if (isAnswerLangActive) {
        setBoilerplateLang(configJson.answer_language);
      } else {
        const firstActive = codingLanguageOptions.find(opt => activeCodes.includes(opt.value));
        const defaultOpt = firstActive || codingLanguageOptions[0];
        if (defaultOpt) {
          const defaultLang = defaultOpt.value || defaultOpt.code;
          setBoilerplateLang(defaultLang);
          updateConfigJson({
            ...configJson,
            answer_language: defaultLang
          });
        }
      }
    }
  }, [codingLanguageOptions, formData.execution_environments, configJson.answer_language]);

  const updateConfigJson = (updated) => {
    onChange({
      target: {
        name: "config_json",
        value: updated
      }
    });
  };

  const handleConfigChange = (nextConfig) => {
    const activeCodes = formData.execution_environments || [];
    const nextTemplates = {};
    activeCodes.forEach(code => {
      const opt = codingLanguageOptions.find(o => String(o.value) === String(code));
      if (opt) {
        nextTemplates[opt.code] = generateBoilerplate(opt.monaco_language_id || opt.code, nextConfig, opt.data_type);
      }
    });

    nextConfig.templates = nextTemplates;
    updateConfigJson(nextConfig);
  };

  const handleSupportedLanguagesChange = (nextCodes) => {
    const nextTemplates = { ...(configJson.templates || {}) };

    // 1. Add templates for newly selected languages
    nextCodes.forEach(code => {
      const opt = codingLanguageOptions.find(o => String(o.value) === String(code));
      if (opt && !nextTemplates[opt.code]) {
        nextTemplates[opt.code] = generateBoilerplate(opt.monaco_language_id || opt.code, configJson, opt.data_type);
      }
    });

    // 2. Remove templates for languages no longer selected
    const activeCodes = nextCodes.map(code => {
      const opt = codingLanguageOptions.find(o => String(o.value) === String(code));
      return opt ? opt.code : null;
    }).filter(Boolean);

    Object.keys(nextTemplates).forEach(code => {
      if (!activeCodes.includes(code)) {
        delete nextTemplates[code];
      }
    });

    const nextConfig = {
      ...configJson,
      templates: nextTemplates
    };

    onChange({
      target: {
        name: "execution_environments",
        value: nextCodes
      }
    });
    
    updateConfigJson(nextConfig);
  };

  const handleAddEmptyArgument = () => {
    let count = configArguments.length + 1;
    let newName = `arg${count}`;
    while (configArguments.some(arg => arg.name.toLowerCase() === newName.toLowerCase())) {
      count++;
      newName = `arg${count}`;
    }
    const nextConfig = {
      ...configJson,
      arguments: [...configArguments, { name: newName, type: "integer" }]
    };
    if (nextConfig.parameters) delete nextConfig.parameters;
    handleConfigChange(nextConfig);
    // Put the newly added row into editing state
    setEditingArgIndex(configArguments.length);
    setEditArgName(newName);
    setEditArgType("integer");
  };

  const handleStartEditArgument = (idx) => {
    setEditingArgIndex(idx);
    setEditArgName(configArguments[idx].name);
    setEditArgType(configArguments[idx].type);
  };

  const handleSaveArgument = (idx) => {
    const trimmed = editArgName.trim();
    if (!trimmed) {
      alert("Argument name cannot be empty!");
      return;
    }
    const isDuplicate = configArguments.some((arg, i) => i !== idx && arg.name.toLowerCase() === trimmed.toLowerCase());
    if (isDuplicate) {
      alert("Argument name must be unique!");
      return;
    }

    const updated = [...configArguments];
    updated[idx] = { name: trimmed, type: editArgType };

    const nextConfig = {
      ...configJson,
      arguments: updated
    };
    if (nextConfig.parameters) delete nextConfig.parameters;
    handleConfigChange(nextConfig);
    setEditingArgIndex(null);
  };

  const handleCancelEditArgument = () => {
    setEditingArgIndex(null);
  };

  const handleDeleteArgument = (index) => {
    const updatedArguments = configArguments.filter((_, idx) => idx !== index);
    const nextConfig = {
      ...configJson,
      arguments: updatedArguments
    };
    if (nextConfig.parameters) delete nextConfig.parameters;
    handleConfigChange(nextConfig);
    if (editingArgIndex === index) {
      setEditingArgIndex(null);
    } else if (editingArgIndex > index) {
      setEditingArgIndex(editingArgIndex - 1);
    }
  };

  // Drag and Drop implementation
  const handleDragStart = (e, index) => {
    e.dataTransfer.setData("text/plain", index);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleDragOverRow = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updated = [...configArguments];
    const dragItem = updated[draggedIndex];
    updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, dragItem);

    const nextConfig = {
      ...configJson,
      arguments: updated
    };
    if (nextConfig.parameters) delete nextConfig.parameters;
    updateConfigJson(nextConfig);
    setDraggedIndex(targetIndex);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDraggedIndex(null);
  };

  const getLanguageId = async (langName) => {
    try {
      const headers = {};
      if (compilerApiKey) {
        headers['X-Auth-Token'] = compilerApiKey;
      }
      const res = await fetch(`${compilerUrl}/languages`, { headers });
      if (res.ok) {
        const languages = await res.json();
        let searchStr = langName.toLowerCase();
        if (searchStr === 'cpp') searchStr = 'c++';
        if (searchStr === 'csharp') searchStr = 'c#';
        if (searchStr === 'shell') searchStr = 'bash';
        
        let found;
        if (searchStr === 'python') {
          found = languages.find(l => {
            const lName = l.name.toLowerCase();
            return lName.includes('python (3.') || lName.includes('python3');
          });
        }
        if (!found) {
          found = languages.find(l => {
            const lName = l.name.toLowerCase();
            return lName.includes(searchStr);
          });
        }
        if (found) return found.id;
      }
    } catch (err) {
      console.error(err);
    }
    const fallbacks = {
      python: 71,
      javascript: 63,
      cpp: 54,
      java: 62,
      c: 50,
      csharp: 51,
      go: 60,
      rust: 73,
      php: 68,
      ruby: 72,
      swift: 83,
      typescript: 74,
      shell: 46
    };
    return fallbacks[langName.toLowerCase()] || 71;
  };

  const handleTestCode = async () => {
    const selectedOpt = codingLanguageOptions.find(opt => String(opt.value) === String(boilerplateLang));
    const langCode = selectedOpt ? selectedOpt.code : "python";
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
      const isCustomApi = selectedOpt && selectedOpt.execution_engine === 'custom_api';
      if (isCustomApi && selectedOpt.execution_api_url) {
        try {
          const response = await callApi(selectedOpt.execution_api_url, {
            method: "POST",
            body: {
              code,
              testCases,
              configJson
            }
          });
          if (response.success && response.data) {
            setTestResult(response.data);
            const firstFailedIdx = response.data.cases?.findIndex(r => !r.passed);
            setSelectedResultCaseIdx(firstFailedIdx !== -1 ? firstFailedIdx : 0);
            if (response.data.passed && onTestPass) {
              onTestPass(code, configJson, boilerplateLang, testCases);
            }
          } else {
            throw new Error(response.message || "Failed to execute tests.");
          }
        } catch (err) {
          console.error(err);
          setTestResult({
            passed: false,
            error: err.message || "Failed to execute tests via backend"
          });
        } finally {
          setTestingCode(false);
        }
        return;
      }

      const langId = selectedOpt && selectedOpt.judge0_language_id ? Number(selectedOpt.judge0_language_id) : await getLanguageId(langCode);
      const monacoLang = selectedOpt ? selectedOpt.monaco_language_id : "python";
      
      let compilerOptions = "";
      if (monacoLang.toLowerCase() === 'java') {
        compilerOptions = "-J-Xms16m -J-Xmx32m -J-XX:+UseSerialGC -J-XX:MaxMetaspaceSize=32m -J-XX:CompressedClassSpaceSize=16m -J-XX:ReservedCodeCacheSize=16m";
      }

      const wrappedCode = wrapCode(code, monacoLang, configJson);
      const cpuTimeLimit = parseFloat(compilerExecutionTimeoutSec) || 10;
      const memoryLimit = parseFloat(compilerMemoryLimitMb) ? parseFloat(compilerMemoryLimitMb) * 1000 : 512 * 1000;

      const promises = testCases.map(async (tc, idx) => {
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (compilerApiKey) {
            headers['X-Auth-Token'] = compilerApiKey;
          }
          const response = await fetch(`${compilerUrl}/submissions?base64_encoded=false&wait=true`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              source_code: wrappedCode,
              language_id: langId,
              stdin: tc.input_data || '',
              cpu_time_limit: cpuTimeLimit,
              memory_limit: memoryLimit,
              compiler_options: compilerOptions
            })
          });

          if (!response.ok) {
            throw new Error(`Compiler status ${response.status}`);
          }

          const result = await response.json();
          const actual = (result.stdout || '').trim();
          const expected = (tc.expected_output || '').trim();
          const passed = result.status?.id === 3 && compareOutputs(actual, expected, configJson.return_type || 'integer');

          return {
            index: idx,
            passed,
            stdin: tc.input_data,
            expected: tc.expected_output,
            stdout: result.stdout,
            stderr: result.stderr,
            compile_output: result.compile_output,
            status: result.status?.description || "Failed"
          };
        } catch (err) {
          return {
            index: idx,
            passed: false,
            stdin: tc.input_data,
            expected: tc.expected_output,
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
        onTestPass(code, configJson, boilerplateLang, testCases);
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

  const handleAddOrUpdateTestCase = () => {
    if (!expectedOutput.trim()) return;

    // Strict validation of input values against argument data types
    if (configArguments.length > 0) {
      for (const arg of configArguments) {
        const val = argumentValues[arg.name];
        const error = validateDataType(val, arg.type, `Argument '${arg.name}'`);
        if (error) {
          alert(error);
          return;
        }
      }
    }

    // Strict validation of expected output against return type
    const retType = configJson.return_type || "integer";
    const outError = validateDataType(expectedOutput, retType, "Expected Output");
    if (outError) {
      alert(outError);
      return;
    }

    let inputDataStr = "";
    if (configArguments.length > 0) {
      const inputs = configArguments.map(arg => argumentValues[arg.name] || "");
      inputDataStr = inputs.join("\n");
    } else {
      inputDataStr = argumentValues["_generic"] || "";
    }

    const newTestCase = {
      input_data: inputDataStr,
      expected_output: expectedOutput,
      is_hidden: isHidden ? 1 : 0,
      position: editingIndex !== null && testCases[editingIndex]?.position
        ? testCases[editingIndex].position
        : testCases.length + 1
    };

    if (editingIndex !== null) {
      const updated = [...testCases];
      updated[editingIndex] = {
        ...updated[editingIndex],
        ...newTestCase
      };
      setTestCases(updated);
      setEditingIndex(null);
    } else {
      setTestCases([...testCases, newTestCase]);
    }

    setArgumentValues({});
    setExpectedOutput("");
    setIsHidden(false);
  };

  const handleEditTestCase = (index) => {
    const tc = testCases[index];
    const inputs = (tc.input_data || "").split("\n");
    const vals = {};
    if (configArguments.length > 0) {
      configArguments.forEach((arg, idx) => {
        vals[arg.name] = inputs[idx] || "";
      });
    } else {
      vals["_generic"] = tc.input_data || "";
    }
    setArgumentValues(vals);
    setExpectedOutput(tc.expected_output || "");
    setIsHidden(tc.is_hidden === 1);
    setEditingIndex(index);
  };

  const handleDeleteTestCase = (index) => {
    const updated = testCases.filter((_, idx) => idx !== index);
    setTestCases(updated);
    if (editingIndex === index) {
      setArgumentValues({});
      setExpectedOutput("");
      setIsHidden(false);
      setEditingIndex(null);
    }
  };

  const handleCancelEdit = () => {
    setArgumentValues({});
    setExpectedOutput("");
    setIsHidden(false);
    setEditingIndex(null);
  };

  const handleSaveClick = () => {
    onSave(testCases);
  };

  const handleSaveAndContinueClick = () => {
    onSaveAndContinue(testCases);
  };

  const checkedCodes = formData.execution_environments || [];
  const filteredBoilerplateOptions = codingLanguageOptions.filter(opt => 
    checkedCodes.includes(opt.value)
  );

  const selectedOpt = codingLanguageOptions.find(opt => String(opt.value) === String(boilerplateLang));

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0" : "space-y-6"}>
        
        {/* 1. Coding Configuration Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Coding Configuration
          </h3>
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-5 space-y-5">
            {/* Supported Languages Multi-select Dropdown with Search */}
            <Field label="Supported Languages" required>
              <MultiSelectDropdown
                name="execution_environments"
                options={codingLanguageOptions.map(l => ({ value: l.value, label: l.label }))}
                selected={checkedCodes}
                placeholder={
                  checkedCodes.length > 0 
                    ? `${checkedCodes.length} language(s) selected` 
                    : "Select Supported Languages..."
                }
                onChange={(name, nextVal) => {
                  handleSupportedLanguagesChange(nextVal);
                }}
                error={formErrors.execution_environments}
              />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Function Name">
                <input
                  type="text"
                  value={localFunctionName}
                  onChange={(e) => setLocalFunctionName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                  onBlur={() => {
                    const finalVal = localFunctionName.trim() || "solve";
                    if (finalVal !== configJson.function_name) {
                      handleConfigChange({ ...configJson, function_name: finalVal });
                    }
                    if (localFunctionName !== finalVal) {
                      setLocalFunctionName(finalVal);
                    }
                  }}
                  placeholder="e.g., findTarget"
                  className="w-full text-xs p-2.5 bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </Field>
              
              <Field label="Return Type" required>
                <select
                  value={configJson.return_type || "integer"}
                  onChange={(e) => handleConfigChange({ ...configJson, return_type: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                >
                  {GENERALIZED_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Arguments Management Block */}
            <div className="space-y-3 pt-2 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-gray-750 font-sans">Argument List</label>
                <button
                  type="button"
                  onClick={handleAddEmptyArgument}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Argument
                </button>
              </div>
              
              {/* Argument list in table format */}
              {configArguments.length === 0 ? (
                <div className="text-[11px] text-gray-400 italic bg-white p-3 rounded-lg border border-gray-150 text-center">
                  No arguments defined. The function will take no arguments.
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 text-gray-500">
                        <th className="py-2 px-3 font-semibold w-10 text-center">Drag</th>
                        <th className="py-2 px-3 font-semibold">Argument Name</th>
                        <th className="py-2 px-3 font-semibold">Type</th>
                        <th className="py-2 px-3 font-semibold text-right w-24">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {configArguments.map((arg, idx) => {
                        const isEditing = editingArgIndex === idx;
                        return (
                          <tr
                            key={idx}
                            onDragOver={(e) => handleDragOverRow(e, idx)}
                            onDrop={handleDrop}
                            className={draggedIndex === idx ? "bg-indigo-50/60 opacity-60 transition-all" : "hover:bg-gray-50/50 transition-colors group"}
                          >
                            {/* Drag Handle Column */}
                            <td className="py-2 px-3 w-10 text-gray-400 align-middle text-center">
                              {!isEditing ? (
                                <div
                                  draggable
                                  onDragStart={(e) => handleDragStart(e, idx)}
                                  onDragEnd={handleDragEnd}
                                  className="cursor-grab active:cursor-grabbing p-1 hover:text-gray-600 rounded inline-block"
                                >
                                  <GripVertical className="w-3.5 h-3.5" />
                                </div>
                              ) : (
                                <div className="p-1 opacity-20 inline-block">
                                  <GripVertical className="w-3.5 h-3.5 text-gray-300" />
                                </div>
                              )}
                            </td>

                            {/* Argument Name Column */}
                            <td className="py-2 px-3 align-middle">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editArgName}
                                  onChange={(e) => setEditArgName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                                  placeholder="Name..."
                                  className="text-xs p-1.5 bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none w-full"
                                />
                              ) : (
                                <span className="font-mono bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                                  {arg.name}
                                </span>
                              )}
                            </td>

                            {/* Argument Type Column */}
                            <td className="py-2 px-3 align-middle w-1/3">
                              {isEditing ? (
                                <select
                                  value={editArgType}
                                  onChange={(e) => setEditArgType(e.target.value)}
                                  className="text-xs p-1.5 bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none w-full"
                                >
                                  {GENERALIZED_TYPES.map(t => (
                                    <option key={t} value={t}>{t}</option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                  {arg.type}
                                </span>
                              )}
                            </td>

                            {/* Actions Column */}
                            <td className="py-2 px-3 text-right align-middle w-24">
                              <div className="flex items-center justify-end gap-1">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveArgument(idx)}
                                      className="text-emerald-600 hover:text-emerald-700 p-1 hover:bg-emerald-50 rounded"
                                      title="Save changes"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCancelEditArgument()}
                                      className="text-gray-400 hover:text-rose-600 p-1 hover:bg-rose-50 rounded"
                                      title="Cancel changes"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditArgument(idx)}
                                      className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-1 rounded"
                                      title="Edit Argument"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteArgument(idx)}
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50 p-1 rounded"
                                      title="Delete Argument"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Boilerplate / Reference Solution Block */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Boilerplate & Reference Solution
          </h3>
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-5 space-y-4">
            
            {/* Template generator tools */}
            <div className="flex flex-col gap-3 bg-white p-4 border border-gray-200 rounded-lg shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-600">Template / Reference Language:</span>
                  <select
                    value={boilerplateLang}
                    onChange={(e) => {
                      const newLang = e.target.value;
                      setBoilerplateLang(newLang);
                      updateConfigJson({
                        ...configJson,
                        answer_language: newLang
                      });
                    }}
                    className="text-xs p-2 bg-gray-50 border border-gray-200 rounded-lg outline-none"
                  >
                    {filteredBoilerplateOptions.length === 0 ? (
                      <option value="">(Select language above)</option>
                    ) : (
                      filteredBoilerplateOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))
                    )}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const confirmRegen = window.confirm("Are you sure you want to regenerate all templates? This will overwrite any custom template modifications.");
                    if (confirmRegen) {
                      const activeCodes = formData.execution_environments || [];
                      const nextTemplates = {};
                      activeCodes.forEach(code => {
                        const opt = codingLanguageOptions.find(o => String(o.value) === String(code));
                        if (opt) {
                          nextTemplates[opt.code] = generateBoilerplate(opt.monaco_language_id || opt.code, configJson, opt.data_type);
                        }
                      });
                      updateConfigJson({
                        ...configJson,
                        templates: nextTemplates
                      });
                      alert("All starter templates regenerated successfully!");
                    }
                  }}
                  disabled={checkedCodes.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200 hover:border-indigo-300 text-indigo-700 hover:bg-indigo-50 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                >
                  <Code className="w-3.5 h-3.5" /> Reset Templates
                </button>
              </div>

              {/* Show starter template code directly on selection with copy icon */}
              {selectedOpt && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Starter Template Code ({selectedOpt.label})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const codeToCopy = generateBoilerplate(selectedOpt.monaco_language_id || selectedOpt.code, configJson, selectedOpt.data_type);
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                          navigator.clipboard.writeText(codeToCopy).then(() => {
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }).catch(err => {
                            console.error("Failed to copy using navigator: ", err);
                          });
                        } else {
                          // Fallback
                          const textArea = document.createElement("textarea");
                          textArea.value = codeToCopy;
                          textArea.style.position = "fixed";  // avoid scrolling to bottom
                          document.body.appendChild(textArea);
                          textArea.focus();
                          textArea.select();
                          try {
                            document.execCommand('copy');
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          } catch (err) {
                            console.error('Fallback copy failed', err);
                          }
                          document.body.removeChild(textArea);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600 transition-all shadow-sm"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Code className="w-3 h-3 text-indigo-600" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="font-mono text-xs text-slate-600 whitespace-pre-wrap max-h-[160px] overflow-y-auto bg-slate-100 p-2.5 rounded border border-slate-150">
                    {generateBoilerplate(selectedOpt.monaco_language_id || selectedOpt.code, configJson, selectedOpt.data_type)}
                  </pre>
                </div>
              )}
            </div>

            {/* Answer solution Monaco Editor */}
            <Field label={`Reference Solution / Answer Text (${selectedOpt?.label || "Select Language"})`}>
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm pt-2 bg-white">
                <Editor
                  height="320px"
                  language={selectedOpt?.monaco_language_id || selectedOpt?.code || "python"}
                  value={formData.answer_text || ""}
                  onChange={(value) => {
                    onChange({
                      target: {
                        name: "answer_text",
                        value: value || ""
                      }
                    });
                  }}
                  theme="light"
                  options={{
                     minimap: { enabled: false },
                     fontSize: 14,
                     lineNumbers: "on",
                     scrollBeyondLastLine: false,
                     automaticLayout: true,
                     tabSize: 4,
                     insertSpaces: true,
                     readOnly: !selectedOpt,
                     scrollbar: {
                       vertical: 'auto',
                       horizontal: 'auto',
                       handleMouseWheel: true,
                       alwaysConsumeMouseWheel: false,
                     },
                     alwaysConsumeMouseWheel: false,
                     mouseWheelScrollSensitivity: 1,
                  }}
                />
              </div>
            </Field>

            {/* Test Reference Solution Block */}
            {selectedOpt && formData.answer_text && formData.answer_text.trim() && testCases.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <PlayCircle className="w-4 h-4 text-emerald-600" />
                    Test Reference Solution ({selectedOpt.label})
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={handleTestCode}
                      disabled={testingCode}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold disabled:opacity-50 transition-colors shadow-sm"
                    >
                      {testingCode ? (
                        <>
                          <svg className="animate-spin h-3.5 w-3.5 text-white shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                          </svg>
                          Executing...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Run Test
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {testResult && (
                  <div className="bg-slate-900 text-slate-300 border border-slate-800 rounded-lg p-3 font-mono text-[11px] space-y-2 mt-2 shadow-inner">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
                      <span className="text-[10px] font-bold text-slate-500">TEST RUN RESULT</span>
                      <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        testResult.passed
                          ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900"
                          : "bg-rose-955/40 text-rose-400 border border-rose-900"
                      }`}>
                        {testResult.passed ? "Passed" : "Failed"}
                      </span>
                    </div>

                    {testResult.error ? (
                      <div className="text-rose-500 font-bold">{testResult.error}</div>
                    ) : (
                      <>
                        {/* List of Test Cases */}
                        <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-800/50">
                          {testResult.cases?.map((c, idx) => {
                            const isSelected = selectedResultCaseIdx === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setSelectedResultCaseIdx(idx)}
                                className={`px-2 py-1 rounded text-[10px] font-bold transition-all border ${
                                  isSelected
                                    ? "bg-slate-800 text-white border-slate-700"
                                    : "bg-slate-950 text-slate-400 border-transparent hover:bg-slate-900 hover:text-slate-300"
                                }`}
                              >
                                <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${
                                  c.passed ? "bg-emerald-500" : "bg-rose-500"
                                }`} />
                                Case #{idx + 1}
                              </button>
                            );
                          })}
                        </div>

                        {/* Selected Test Case Details */}
                        {testResult.cases?.[selectedResultCaseIdx] && (() => {
                          const activeCase = testResult.cases[selectedResultCaseIdx];
                          return (
                            <div className="space-y-2 mt-2">
                              <div className="flex items-center justify-between text-[10px] text-slate-500">
                                <span>Status: <span className={activeCase.passed ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>{activeCase.status}</span></span>
                                <span>Case #{selectedResultCaseIdx + 1} ({testCases[selectedResultCaseIdx]?.is_hidden === 1 ? "Hidden" : "Visible"})</span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px] text-slate-400">
                                <div>
                                  <span className="text-slate-500 font-bold block">INPUT ARGUMENT VALUE</span>
                                  <pre className="mt-0.5 bg-slate-950 p-1.5 rounded border border-slate-800 text-slate-300 whitespace-pre-wrap max-h-16 overflow-y-auto font-mono">{activeCase.stdin || "(empty)"}</pre>
                                </div>
                                <div>
                                  <span className="text-slate-500 font-bold block">EXPECTED OUTPUT</span>
                                  <pre className="mt-0.5 bg-slate-950 p-1.5 rounded border border-slate-800 text-slate-300 whitespace-pre-wrap max-h-16 overflow-y-auto font-mono">{activeCase.expected || "(empty)"}</pre>
                                </div>
                              </div>

                              <div className="space-y-1.5 pt-1.5 border-t border-slate-800/40 text-[10px]">
                                {activeCase.compile_output && (
                                  <div>
                                    <span className="text-amber-500 font-bold block uppercase">Compile Output:</span>
                                    <pre className="whitespace-pre-wrap text-amber-305 mt-0.5 p-1.5 bg-slate-950 rounded border border-slate-800 max-h-24 overflow-y-auto font-mono">{activeCase.compile_output}</pre>
                                  </div>
                                )}
                                {activeCase.stderr && (
                                  <div>
                                    <span className="text-rose-500 font-bold block uppercase">Runtime Error / Stderr:</span>
                                    <pre className="whitespace-pre-wrap text-rose-305 mt-0.5 p-1.5 bg-slate-950 rounded border border-slate-800 max-h-24 overflow-y-auto font-mono">{activeCase.stderr}</pre>
                                  </div>
                                )}
                                <div>
                                  <span className="text-slate-400 font-bold block uppercase font-mono">Actual Output:</span>
                                  <pre className="whitespace-pre-wrap text-emerald-400 mt-0.5 p-1.5 bg-slate-950 rounded border border-slate-800 max-h-24 overflow-y-auto font-mono">{activeCase.stdout || "(empty)"}</pre>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 3. Test Cases Management Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Test Cases Management
          </h3>
          
          {/* Dynamic Test Case Inputs Form */}
          <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4 shadow-sm">
            <div className="text-sm font-bold text-gray-700">
              {editingIndex !== null ? "Edit Test Case" : "Add New Test Case"}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Dynamic Argument inputs */}
              <div className="space-y-4">
                {configArguments.length === 0 ? (
                  <Field label="Input Argument Value">
                    <textarea
                      value={argumentValues["_generic"] || ""}
                      onChange={(e) => setArgumentValues({ ...argumentValues, _generic: e.target.value })}
                      placeholder="Enter raw input data passed as argument value..."
                      rows={3}
                      className="w-full text-xs font-mono p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    />
                  </Field>
                ) : (
                  configArguments.map((arg, idx) => (
                    <Field key={idx} label={`Argument: ${arg.name} (${arg.type})`}>
                      <textarea
                        value={argumentValues[arg.name] || ""}
                        onChange={(e) => setArgumentValues({ ...argumentValues, [arg.name]: e.target.value })}
                        placeholder={`Enter value for ${arg.name}...`}
                        rows={2}
                        className="w-full text-xs font-mono p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                      />
                      <span className="text-[10px] text-gray-400 block mt-1">
                        {TYPE_REPRESENTATIONS[arg.type] || ""}
                      </span>
                    </Field>
                  ))
                )}
              </div>
              
              {/* Expected Output with return type representation */}
              <div className="space-y-4">
                <Field label={`Expected Output (${configJson.return_type || "integer"})`} required>
                  <textarea
                    value={expectedOutput}
                    onChange={(e) => setExpectedOutput(e.target.value)}
                    placeholder="Enter expected returned output..."
                    rows={configArguments.length > 1 ? configArguments.length * 3 : 3}
                    className="w-full text-xs font-mono p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                  <span className="text-[10px] text-gray-400 block mt-1">
                    {TYPE_REPRESENTATIONS[configJson.return_type] || ""}
                  </span>
                </Field>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-3">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isHidden}
                  onChange={(e) => setIsHidden(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <span className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                  {isHidden ? <EyeOff className="w-3.5 h-3.5 text-rose-500" /> : <Eye className="w-3.5 h-3.5 text-indigo-500" />}
                  Hidden Test Case (Hidden from candidate during exam)
                </span>
              </label>

              <div className="flex items-center gap-2">
                {editingIndex !== null && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-50 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddOrUpdateTestCase}
                  disabled={!expectedOutput.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingIndex !== null ? "Update Test Case" : "Add Test Case"}
                </button>
              </div>
            </div>
          </div>

          {/* Test Case List Block */}
          <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
            <div className="bg-gray-55 px-4 py-2.5 border-b border-gray-200 text-xs font-bold text-gray-600">
              Registered Test Cases ({testCases.length})
            </div>
            
            {testCases.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 italic">
                No test cases registered yet. Please add at least one test case.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-[300px] overflow-y-auto">
                {testCases.map((tc, idx) => (
                  <div key={idx} className="p-3.5 flex items-start gap-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex-shrink-0 h-5 w-5 bg-indigo-50 border border-indigo-150 rounded-full flex items-center justify-center text-[10px] font-black text-indigo-700 mt-0.5">
                      {idx + 1}
                    </div>
                    
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Input Argument Value</span>
                        <pre className="mt-0.5 font-mono text-[10px] bg-gray-50 border border-gray-100 rounded p-1.5 whitespace-pre-wrap max-h-20 overflow-y-auto text-gray-700">
                          {tc.input_data || "(empty)"}
                        </pre>
                      </div>
                      
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Expected Output</span>
                        <pre className="mt-0.5 font-mono text-[10px] bg-gray-50 border border-gray-100 rounded p-1.5 whitespace-pre-wrap max-h-20 overflow-y-auto text-gray-700">
                          {tc.expected_output || "(empty)"}
                        </pre>
                      </div>
                    </div>

                    <div className="flex-shrink-0 flex items-center gap-3 self-center">
                      {tc.is_hidden === 1 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 border border-rose-150 text-[9px] font-bold text-rose-700">
                          <EyeOff className="w-2.5 h-2.5" /> Hidden
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-150 text-[9px] font-bold text-indigo-700">
                          <Eye className="w-2.5 h-2.5" /> Visible
                        </span>
                      )}

                      <div className="flex items-center gap-1.5 border-l border-gray-150 pl-3">
                        <button
                          type="button"
                          onClick={() => handleEditTestCase(idx)}
                          className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded transition-colors"
                          title="Edit Test Case"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => handleDeleteTestCase(idx)}
                          className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                          title="Delete Test Case"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {isLayer && (
        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={submitting}
          onSave={handleSaveClick}
          onSaveAndContinue={handleSaveAndContinueClick}
          onCancel={onCancel}
          showSaveAndContinue={true}
          saveLabel="Save"
          saveDisabled={saveDisabled}
        />
      )}
    </div>
  );
}
