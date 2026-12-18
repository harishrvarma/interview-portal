import { useEffect, useState } from "react";
import { useExecutionEnvironment } from "@/hooks/backend/executionEnvironment/useExecutionEnvironment";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { Eye } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import Layer from "@/components/backend/core/Layer";
import { NATIVE_TYPES, generateBoilerplate, wrapCode } from "@/utils/codeRunner";

const sampleConfig = {
  function_name: "solve",
  arguments: [
    { name: "param1", type: "integer" },
    { name: "param2", type: "integer_array" }
  ],
  return_type: "integer"
};

const SUPPORTED_MONACO_LANGS = [
  'python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'csharp',
  'go', 'rust', 'php', 'ruby', 'swift', 'shell', 'sql'
];

function isLangSupported(row) {
  return row && row.monaco_language_id && SUPPORTED_MONACO_LANGS.includes(row.monaco_language_id.toLowerCase());
}

function CodeBlock({ code, title }) {
  const [copied, setCopied] = useState(false);

  const fallbackCopyText = (text) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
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
  };

  const handleCopy = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch(() => {
          fallbackCopyText(code);
        });
    } else {
      fallbackCopyText(code);
    }
  };

  return (
    <div className="relative mt-2 rounded-lg bg-gray-900 p-4 font-mono text-sm text-gray-100">
      <div className="flex justify-between items-center mb-2 border-b border-gray-800 pb-2">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</span>
        <button
          onClick={handleCopy}
          className="text-xs bg-gray-800 hover:bg-gray-750 text-gray-350 px-2.5 py-1 rounded transition-colors"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre">{code}</pre>
    </div>
  );
}

function renderCell(columnCode, row) {
  const val = row[columnCode];
  switch (columnCode) {
    case "data_type":
      if (!val || typeof val !== 'object') return <span className="italic text-slate-400 text-[10px]">—</span>;
      return (
        <div className="flex flex-wrap gap-1">
          {['integer', 'float', 'string', 'boolean'].map(k => (
            val[k] ? (
              <span key={k} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-150">
                <span className="text-indigo-400 font-normal">{k}:</span>
                <span>{val[k]}</span>
              </span>
            ) : null
          ))}
        </div>
      );
    case "runtime_type":
      if (val === "programming_language") return "Programming Language";
      if (val === "database") return "Database";
      if (val === "scripting") return "Scripting";
      if (val === "shell") return "Shell";
      if (val === "other") return "Other";
      return val ?? "—";
    case "supports_stdin":
    case "supports_function_mode":
    case "is_supported_in_judge0":
    case "is_supported_in_monaco":
    case "is_working":
    case "is_active":
      return val === 1 ? "Yes" : "No";
    default:
      return val ?? "—";
  }
}

function ExecutionEnvironmentGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();
  const [selectedBoilerplate, setSelectedBoilerplate] = useState(null);
  const [activeTab, setActiveTab] = useState("starter"); // "starter" | "full"

  const col = useExecutionEnvironment({
    defaultSortBy: defaultSort?.field || "id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  const handleViewBoilerplate = (row) => {
    setSelectedBoilerplate(row);
    setActiveTab("starter");
  };

  let starterCode = "";
  let fullScriptCode = "";
  if (selectedBoilerplate) {
    const monacoLang = selectedBoilerplate.monaco_language_id || "python";
    starterCode = generateBoilerplate(monacoLang, sampleConfig, selectedBoilerplate.data_type);
    fullScriptCode = wrapCode(starterCode, monacoLang, sampleConfig);
  }

  return (
    <>
      <Grid
        title={entityName || "Execution Environments"}
        fetchUrl={col.baseUrl}
        rows={col.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}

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

        renderCell={renderCell}

        onMassActionSuccess={() => {
          col.fetchInitialData();
          showFlash("success", "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}

        renderRowActions={(row) => {
          const isAvailable = isLangSupported(row);

          if (!isAvailable) {
            return (
              <Tooltip label="Boilerplate not available">
                <button
                  className="p-1 rounded border border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed flex items-center justify-center"
                  type="button"
                  disabled
                >
                  <Icon icon={Eye} size={14} />
                </button>
              </Tooltip>
            );
          }

          return (
            <Tooltip label="View Boilerplate Templates">
              <button
                onClick={() => handleViewBoilerplate(row)}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
                type="button"
              >
                <Icon icon={Eye} size={14} />
              </button>
            </Tooltip>
          );
        }}
      />

      <Layer
        open={!!selectedBoilerplate}
        onClose={() => setSelectedBoilerplate(null)}
        title={`${selectedBoilerplate?.runtime_name || ""} Templates`}
        widthClass="max-w-2xl"
      >
        {selectedBoilerplate && (
          <div className="flex flex-col h-full gap-4">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab("starter")}
                className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === "starter"
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Starter Template Code
              </button>
              <button
                onClick={() => setActiveTab("full")}
                className={`py-2 px-4 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === "full"
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                Full Script Wrapper
              </button>
            </div>

            <div className="flex-1 overflow-auto">
              <div className="text-xs text-gray-500 mb-2">
                Sample configuration used: <code className="bg-gray-100 px-1 py-0.5 rounded">solve(param1: integer, param2: integer_array) -&gt; integer</code>
              </div>
              {activeTab === "starter" ? (
                <CodeBlock code={starterCode} title="Starter Template" />
              ) : (
                <CodeBlock code={fullScriptCode} title="Full Executable Script Wrapper" />
              )}
            </div>
          </div>
        )}
      </Layer>
    </>
  );
}

function ExecutionEnvironmentGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <ExecutionEnvironmentGridInner />;
}

export default function ExecutionEnvironmentGrid() {
  return (
    <EntityConfigProvider entityCode="execution_environment">
      <ExecutionEnvironmentGridLoader />
    </EntityConfigProvider>
  );
}
