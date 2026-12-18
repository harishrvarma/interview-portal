import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  AlertCircle,
  CheckCircle,
  Download,
  Database,
  Info,
  Search,
  FileSpreadsheet,
  Sparkles,
  CheckCircle2,
  RefreshCw
} from "lucide-react";
import Button from "@/components/backend/core/Button";
import { callApi } from "@/lib/api";
import { useFlash } from "@/context/FlashContext";

export default function QuestionImport() {
  const { showFlash } = useFlash();
  const navigate = useNavigate();

  // Wizard Steps state
  const [step, setStep] = useState(1);
  const [questionTypes, setQuestionTypes] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [selectedFormat, setSelectedFormat] = useState("MCQ");

  // File & Validation states
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [pageError, setPageError] = useState(null);
  const [issueSearch, setIssueSearch] = useState("");

  const fileInputRef = useRef(null);
  const csvTextRef = useRef("");

  const resetCsvFile = () => {
    setFile(null);
    setResult(null);
    setPageError(null);
    setIssueSearch("");
    csvTextRef.current = "";
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const goToStep = (targetStep) => {
    if (targetStep < step) {
      resetCsvFile();
    }
    setStep(targetStep);
  };

  // Fetch question types on mount
  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const response = await callApi("/question-types/list", {
          method: "POST",
          body: { status: [1] }
        });
        if (response.success && response.data?.grid_rows) {
          setQuestionTypes(response.data.grid_rows);
        }
      } catch (err) {
        console.error("Failed to fetch question types:", err);
      } finally {
        setLoadingTypes(false);
      }
    };
    fetchTypes();
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.name.endsWith(".csv")) {
      processFile(droppedFile);
    } else {
      setPageError("Invalid file format. Please upload a valid CSV (.csv) file.");
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      processFile(selectedFile);
      e.target.value = "";
    }
  };

  const processFile = (file) => {
    setFile(file);
    setResult(null);
    setPageError(null);
    setValidating(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const csvText = e.target.result;
      csvTextRef.current = csvText;

      try {
        const response = await callApi("/questions/validate-import", {
          method: "POST",
          body: { csvText }
        });
        setResult(response.data);
        setStep(3);
      } catch (err) {
        setPageError(err.message || "Failed to validate CSV file.");
      } finally {
        setValidating(false);
      }
    };
    reader.onerror = () => {
      setPageError("Error reading file.");
      setValidating(false);
    };
    reader.readAsText(file);
  };

  const handleSave = async () => {
    if (!result || (result.validCount ?? 0) === 0 || !csvTextRef.current) return;
    setSaving(true);
    setPageError(null);
    try {
      await callApi("/questions/save-import", {
        method: "POST",
        body: { csvText: csvTextRef.current }
      });
      showFlash("success", `${result.validCount} valid question record(s) imported and saved successfully.`);
      navigate("/admin/questions");
    } catch (err) {
      setPageError(err.message || "Failed to import questions.");
    } finally {
      setSaving(false);
    }
  };

  const downloadInvalidRecords = () => {
    if (!result || !result.invalidCsvText) return;
    const csvContent = "\ufeff" + result.invalidCsvText;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `invalid_question_records_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const sampleFileUrl = `${(import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api").replace(/\/api\/?$/, "")}/public/question/import/mcq_sample.csv`;

  // Filtered issue log for step 3
  const filteredErrors = useMemo(() => {
    if (!result?.errors) return [];
    if (!issueSearch.trim()) return result.errors;
    const term = issueSearch.toLowerCase();
    return result.errors.filter(
      (err) => String(err.index).includes(term) || err.message.toLowerCase().includes(term)
    );
  }, [result?.errors, issueSearch]);

  const formats = [
    {
      id: "MCQ",
      title: "MCQ (Single / Multiple Choice)",
      description: "Import single or multi-select option questions with dynamic option keys.",
      enabled: true,
      badge: "Active",
      types: ["Single Choice", "Multiple Choice"]
    },
    {
      id: "SQL_QUERY",
      title: "SQL Query Assessment",
      description: "Import SQL questions with schema DDL, test data, and expected query outputs.",
      enabled: false,
      badge: "Coming Soon",
      types: ["SQL Query"]
    },
    {
      id: "CODING",
      title: "Coding Problems",
      description: "Import programming problems with hidden test cases and multi-language support.",
      enabled: false,
      badge: "Coming Soon",
      types: ["Coding Problem"]
    },
    {
      id: "Descriptive",
      title: "Descriptive & Essay",
      description: "Import long-form evaluation prompts for manual assessor scoring.",
      enabled: false,
      badge: "Coming Soon",
      types: ["Descriptive"]
    },
    {
      id: "Ordering",
      title: "Ordering & Sequence",
      description: "Import sequence ordering items for interactive drag-and-drop matching.",
      enabled: false,
      badge: "Coming Soon",
      types: ["Ordering"]
    }
  ];

  return (
    <div className="w-full max-w-[1500px] mx-auto py-6 px-4 md:px-8 space-y-6">
      {/* Page Loader/Overlay */}
      {saving && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 animate-spin rounded-full border-4 border-orange-500 border-t-transparent shadow-2xl" />
          <span className="text-base font-bold text-white tracking-wide">Importing question records, please wait...</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-600 shadow-sm">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Import Questions</h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/admin/questions")}
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-300 rounded-xl px-4 py-2.5 transition-all shadow-sm self-start md:self-auto cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Questions
        </button>
      </div>

      {/* Progress / Wizard Stepper Header */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
          {/* Step 1 Indicator */}
          <div
            onClick={() => step > 1 && goToStep(1)}
            className={`flex items-center gap-4 p-3 rounded-xl transition-all ${
              step === 1
                ? "bg-orange-50/80 border border-orange-200 shadow-sm"
                : step > 1
                ? "cursor-pointer hover:bg-gray-50"
                : "opacity-60"
            }`}
          >
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-extrabold transition-all shadow-sm ${
                step >= 1 ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-600"
              }`}
            >
              {step > 1 ? <CheckCircle2 className="h-5 w-5" /> : "1"}
            </div>
            <div>
              <span className="block text-xs font-extrabold text-gray-900 uppercase tracking-wide">1. Select Format</span>
              <span className="block text-[11px] text-gray-500">Pick format & view template</span>
            </div>
          </div>

          {/* Step 2 Indicator */}
          <div
            onClick={() => step > 2 && goToStep(2)}
            className={`flex items-center gap-4 p-3 rounded-xl transition-all ${
              step === 2
                ? "bg-orange-50/80 border border-orange-200 shadow-sm"
                : step > 2
                ? "cursor-pointer hover:bg-gray-50"
                : "opacity-60"
            }`}
          >
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-extrabold transition-all shadow-sm ${
                step >= 2 ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-600"
              }`}
            >
              {step > 2 ? <CheckCircle2 className="h-5 w-5" /> : "2"}
            </div>
            <div>
              <span className="block text-xs font-extrabold text-gray-900 uppercase tracking-wide">2. Upload CSV</span>
              <span className="block text-[11px] text-gray-500">Drag & drop your CSV file</span>
            </div>
          </div>

          {/* Step 3 Indicator */}
          <div
            className={`flex items-center gap-4 p-3 rounded-xl transition-all ${
              step === 3 ? "bg-orange-50/80 border border-orange-200 shadow-sm" : "opacity-60"
            }`}
          >
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-extrabold transition-all shadow-sm ${
                step === 3 ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-600"
              }`}
            >
              3
            </div>
            <div>
              <span className="block text-xs font-extrabold text-gray-900 uppercase tracking-wide">3. Review & Save</span>
              <span className="block text-[11px] text-gray-500">Validation report & commit</span>
            </div>
          </div>
        </div>
      </div>

      {/* Global Error Notice */}
      {pageError && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 shadow-sm">
          <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="font-bold text-sm">Import Notice</p>
            <p className="text-xs mt-0.5 leading-relaxed">{pageError}</p>
          </div>
        </div>
      )}

      {/* STEP 1 & 2: Split 2-Column Responsive Layout */}
      {(step === 1 || step === 2) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Work Area (Left 8 Cols on Large Screens) */}
          <div className="lg:col-span-8 space-y-6">
            {step === 1 && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
                <div className="border-b border-gray-100 pb-4">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-orange-500" />
                    Select Question Import Format
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Choose the question structure that matches your CSV data payload.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {formats.map((fmt) => {
                    const isSelected = selectedFormat === fmt.id;
                    return (
                      <div
                        key={fmt.id}
                        onClick={() => {
                          if (fmt.enabled) {
                            setSelectedFormat(fmt.id);
                            resetCsvFile();
                          }
                        }}
                        className={`relative rounded-2xl border p-5 transition-all duration-200 select-none flex flex-col justify-between ${
                          fmt.enabled
                            ? isSelected
                              ? "border-orange-500 bg-orange-50/30 ring-2 ring-orange-500/20 shadow-md cursor-pointer"
                              : "border-gray-200 bg-white hover:border-orange-300 hover:shadow-md cursor-pointer"
                            : "border-gray-200 bg-gray-50/60 opacity-60 cursor-not-allowed"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <h3 className={`font-bold text-sm ${isSelected ? "text-orange-600" : "text-gray-900"}`}>
                              {fmt.title}
                            </h3>
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                fmt.enabled
                                  ? "bg-orange-100 text-orange-700"
                                  : "bg-gray-200 text-gray-600"
                              }`}
                            >
                              {fmt.badge}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 leading-relaxed">{fmt.description}</p>
                        </div>

                        {fmt.enabled && (
                          <div className="mt-4 pt-3 border-t border-orange-100/60 flex flex-wrap gap-1.5">
                            {fmt.types.map((t) => (
                              <span
                                key={t}
                                className="bg-white border border-orange-200 text-orange-700 text-[10px] font-bold px-2.5 py-0.5 rounded-md"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-end border-t border-gray-150 pt-5">
                  <Button
                    variant="primary"
                    onClick={() => setStep(2)}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Proceed to Upload
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <Upload className="h-5 w-5 text-orange-500" />
                      Upload CSV File ({selectedFormat})
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Drag & drop your CSV or browse files to initiate record parsing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 border border-orange-200 px-3.5 py-2 rounded-xl transition-all self-start md:self-auto cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Change Format
                  </button>
                </div>

                {/* Drag and Drop Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-all duration-300 min-h-[240px] ${
                    dragOver
                      ? "border-orange-500 bg-orange-50/50 scale-[0.99]"
                      : "border-gray-300 hover:border-orange-400 bg-slate-50/40 hover:bg-orange-50/20"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".csv"
                    className="hidden"
                  />
                  <div className="h-16 w-16 rounded-full bg-orange-100/80 flex items-center justify-center text-orange-600 mb-4 shadow-inner">
                    <Upload className="h-8 w-8" />
                  </div>
                  <p className="text-sm font-bold text-gray-800 text-center">
                    {file ? `Selected: ${file.name}` : "Drag & drop your CSV file here, or click to browse"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Supports UTF-8 encoded CSV files (.csv)</p>
                </div>

                {/* Loading State */}
                {validating && (
                  <div className="flex items-center justify-center p-6 gap-3 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="h-6 w-6 animate-spin rounded-full border-3 border-orange-500 border-t-transparent" />
                    <span className="text-xs font-bold text-slate-700 animate-pulse">
                      Parsing CSV columns, integrity rules & record lookups...
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-gray-150 pt-5">
                  <Button
                    variant="secondary"
                    onClick={() => goToStep(1)}
                    className="font-bold text-xs px-5 py-2.5 rounded-xl border border-gray-300 cursor-pointer"
                  >
                    Back
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Format & Guidelines Sidebar (Right 4 Cols on Large Screens) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md space-y-5 sticky top-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  CSV Guidelines
                </h3>
                <span className="text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                  MCQ Spec
                </span>
              </div>

              <div className="space-y-4 text-xs leading-relaxed text-slate-300">
                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Supported Types</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-400">
                    <li><strong className="text-white">Single Choice:</strong> Set <code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">correct_option</code> to option key (e.g. <code className="text-orange-300 font-mono">A</code>).</li>
                    <li><strong className="text-white">Multiple Choice:</strong> Set comma-separated option keys (e.g. <code className="text-orange-300 font-mono">A,B</code>).</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Mandatory Columns</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-400">
                    <li><code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">index</code>: Unique row integer ID.</li>
                    <li><code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">question_text</code> or <code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">image 1</code>: Required.</li>
                    <li><code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">correct_option</code>: Option keys matching headers.</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Options & Lookups</h4>
                  <p className="text-slate-400">
                    Headers starting with <code className="bg-slate-800 px-1 py-0.5 rounded text-orange-300 font-mono">option </code> (e.g. <code className="text-orange-300 font-mono">option A</code>, <code className="text-orange-300 font-mono">option B</code>). Minimum 2 options required.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <a
                  href={sampleFileUrl}
                  download="mcq_sample.csv"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold text-slate-900 bg-orange-400 hover:bg-orange-300 px-4 py-2.5 rounded-xl transition-all shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  Download Sample CSV
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Full-Width Validation Review & Save */}
      {step === 3 && result && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 pb-4 gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-orange-500" />
                Step 3: CSV Validation Report & Commit
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Review parsed records, error diagnostics, and execute import into the question bank.
              </p>
            </div>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-50 border border-orange-200 px-3.5 py-2 rounded-xl transition-all self-start md:self-auto cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Upload Another File
            </button>
          </div>

          {/* Fatal Error vs Success Notice */}
          {result.fatalError ? (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700">
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-red-600" />
              <div>
                <p className="font-bold text-sm">Critical Import Error</p>
                <p className="text-xs mt-1 leading-relaxed">{result.fatalError}</p>
              </div>
            </div>
          ) : (
            <div
              className={`flex items-start gap-3 p-4 border rounded-2xl ${
                result.isValid
                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                  : "bg-amber-50/80 border-amber-200 text-amber-900"
              }`}
            >
              {result.isValid ? (
                <CheckCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-amber-600" />
              )}
              <div className="flex-1">
                <p className="font-bold text-sm">
                  {result.isValid ? "CSV validation succeeded!" : "CSV validation completed with warnings."}
                </p>
                <p className="text-xs mt-0.5 leading-relaxed">
                  {result.isValid
                    ? "All question records were parsed successfully and are ready for database import."
                    : `Found ${result.errors?.length || 0} validation issue(s). You can proceed to import valid rows or download invalid rows to correct them.`}
                </p>
              </div>
            </div>
          )}

          {/* Metric Dashboard Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 text-center shadow-xs">
              <span className="block text-xs font-extrabold text-emerald-700 uppercase tracking-wider">Valid Records</span>
              <span className="block text-3xl font-black text-emerald-800 mt-1">{result.validCount ?? 0}</span>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-5 text-center shadow-xs">
              <span className="block text-xs font-extrabold text-rose-700 uppercase tracking-wider">Invalid Records</span>
              <span className="block text-3xl font-black text-rose-800 mt-1">{result.invalidCount ?? 0}</span>
            </div>
            {Object.entries(result.summary || {}).map(([type, count]) => (
              <div key={type} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center shadow-xs">
                <span className="block text-xs font-extrabold text-slate-600 uppercase tracking-wider">{type}</span>
                <span className="block text-3xl font-black text-slate-800 mt-1">{count}</span>
              </div>
            ))}
          </div>

          {/* Detailed Error Diagnostic Table with Filter */}
          {result.errors && result.errors.length > 0 && (
            <div className="border border-red-200 rounded-2xl overflow-hidden shadow-sm bg-white space-y-0">
              <div className="bg-red-50/80 px-5 py-4 border-b border-red-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <h3 className="text-xs font-extrabold text-red-900 uppercase tracking-wider">
                    Detailed Issue Log ({result.errors.length})
                  </h3>
                </div>

                {/* Issue Filter Search Input */}
                <div className="relative w-full md:w-64 flex items-center">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-red-400 pointer-events-none" />
                  <input
                    type="text"
                    value={issueSearch}
                    onChange={(e) => setIssueSearch(e.target.value)}
                    placeholder="Search by row or issue..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-red-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-red-400 text-gray-800 placeholder-red-300"
                  />
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                {filteredErrors.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400 italic">No matching issues found.</div>
                ) : (
                  filteredErrors.slice(0, 60).map((err, idx) => (
                    <div key={idx} className="flex items-start gap-4 p-4 text-xs hover:bg-slate-50 transition-colors">
                      <span className="font-mono font-bold bg-red-100 text-red-800 px-2.5 py-1 rounded-md min-w-[70px] text-center">
                        Row {err.index}
                      </span>
                      <span className="text-red-700 font-medium flex-1 pt-0.5 leading-relaxed">{err.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Action Dock Footer */}
          <div className="flex items-center justify-between border-t border-gray-150 pt-5 mt-4">
            <Button
              variant="secondary"
              onClick={() => goToStep(2)}
              className="font-bold text-xs px-5 py-2.5 rounded-xl border border-gray-300 cursor-pointer"
            >
              Back
            </Button>

            <div className="flex items-center gap-3">
              <Button
                variant="danger"
                onClick={downloadInvalidRecords}
                disabled={!result || (result.invalidCount ?? 0) === 0}
                className="gap-2 font-bold text-xs px-5 py-2.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download Invalid Rows CSV
              </Button>

              <Button
                variant="primary"
                onClick={handleSave}
                disabled={saving || !result || (result.validCount ?? 0) === 0}
                className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all gap-2 flex items-center disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {saving ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Database className="h-4 w-4" />
                )}
                Import Valid Records
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
