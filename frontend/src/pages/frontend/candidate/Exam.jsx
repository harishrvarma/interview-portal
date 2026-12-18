
import React from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Timer,
  AlertTriangle,
  CheckCircle,
  Code,
  Database,
  ArrowUp,
  ArrowDown,
  Info,
  ChevronRight,
  ChevronDown,
  Save,
  Hand,
  CameraOff,
  Sun,
  Moon
} from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useCandidateExam } from '@/hooks/frontend/assessment/candidate/paper';
import { useExamViolations } from '@/hooks/frontend/assessment/candidate/useExamViolations';
import WebcamProctor from '@/components/frontend/candidate/WebcamProctor';
import InstructionsModal from '@/components/frontend/candidate/InstructionsModal';
import OverlayLoader from '@/components/frontend/core/OverlayLoader';
import Footer from '@/components/frontend/core/Footer';
import Button from '@/components/frontend/core/Button';
import TextareaInput from '@/components/frontend/core/form-elements/TextareaInput';
import SelectInput from '@/components/frontend/core/form-elements/SelectInput';
import ConfirmModal from '@/components/frontend/core/ConfirmModal';
import ToastNotification from '@/components/frontend/core/ToastNotification';
import Editor from '@monaco-editor/react';
import { wrapCode, compareOutputs } from '@/utils/codeRunner';
import { renderInsertTables } from "@/utils/sqlParser.jsx";

const formatTimeSpent = (seconds) => {
  const sec = seconds || 0;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const getLanguageId = async (langName, apiUrl = 'http://192.168.0.98:2358', apiKey = '') => {
  try {
    const headers = {};
    if (apiKey) {
      headers['X-Auth-Token'] = apiKey;
    }
    const res = await fetch(`${apiUrl}/languages`, { headers });
    if (res.ok) {
      const languages = await res.json();
      let searchStr = langName.toLowerCase();
      if (searchStr.startsWith('c_')) searchStr = 'c';
      if (searchStr.startsWith('cpp_')) searchStr = 'c++';
      if (searchStr === 'cpp') searchStr = 'c++';
      if (searchStr === 'csharp') searchStr = 'c#';
      if (searchStr === 'shell') searchStr = 'bash';

      let found;
      if (searchStr.includes('python')) {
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
      if (found) {
        return found.id;
      }
    }
  } catch (err) {
    console.error('Failed to fetch languages from Judge0, using fallbacks:', err);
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
    shell: 46,
    kotlin: 78,
    scala: 81,
    lua: 64,
    perl: 85,
    r: 80,
    sql: 82
  };
  let searchKey = langName.toLowerCase();
  if (searchKey.startsWith('c_')) searchKey = 'c';
  if (searchKey.startsWith('cpp_')) searchKey = 'cpp';
  return fallbacks[searchKey] || 71;
};

const getParsedConfig = (question) => {
  if (!question || !question.config_json) return {};
  if (typeof question.config_json === 'string') {
    try {
      return JSON.parse(question.config_json);
    } catch (e) {
      console.error("Failed to parse config_json string:", e);
      return {};
    }
  }
  return question.config_json;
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
    <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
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
                <td key={cIdx} className="p-2 border-r border-slate-100 last:border-r-0 font-medium text-slate-700">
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

export default function ExamWindow() {
  const { url_key } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isViewMode = searchParams.get('view') === '1';
  const [toast, setToast] = React.useState(null);

  const exam = useCandidateExam(url_key, undefined, isViewMode);

  usePageTitle(exam?.paper?.assessment_paper?.title || 'Exam');
  const [compiling, setCompiling] = React.useState(false);
  const [compilerResult, setCompilerResult] = React.useState(null);
  const [selectedResultCaseIdx, setSelectedResultCaseIdx] = React.useState(0);
  const [workingLanguages, setWorkingLanguages] = React.useState([]);
  const [compilerError, setCompilerError] = React.useState(null);
  const [testingLangs, setTestingLangs] = React.useState(false);
  const [pendingLangChange, setPendingLangChange] = React.useState(null);
  const [editorTheme, setEditorTheme] = React.useState('light');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = React.useState(false);
  const langDropdownRef = React.useRef(null);

  React.useEffect(() => {
    function handleClickOutside(event) {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target)) {
        setIsLangDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const testLanguages = React.useCallback(async (settings) => {
    try {
      const cached = sessionStorage.getItem('compiler_working_languages');
      const cachedError = sessionStorage.getItem('compiler_error');
      if (cached) {
        setWorkingLanguages(JSON.parse(cached));
        setTestingLangs(false);
        return;
      } else if (cachedError) {
        setCompilerError(cachedError);
        setWorkingLanguages([]);
        setTestingLangs(false);
        return;
      }
    } catch (e) {
      console.warn("sessionStorage read failed:", e);
    }

    setTestingLangs(true);
    setCompilerError(null);

    const apiUrl = settings?.api_url || 'http://192.168.0.98:2358';
    const apiKey = settings?.api_key || '';

    const fetchWithTimeout = (url, options = {}, timeout = 2500) => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Timeout")), timeout);
        fetch(url, options)
          .then(res => {
            clearTimeout(timer);
            resolve(res);
          })
          .catch(err => {
            clearTimeout(timer);
            reject(err);
          });
      });
    };

    let availableLangs;
    try {
      const headers = {};
      if (apiKey) {
        headers['X-Auth-Token'] = apiKey;
      }
      const res = await fetchWithTimeout(`${apiUrl}/languages`, { headers }, 3000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      availableLangs = await res.json();
    } catch (err) {
      console.error("Compiler server unreachable:", err);
      setCompilerError("Compiler service is currently unreachable.");
      setWorkingLanguages([]);
      setTestingLangs(false);
      return;
    }

    const candidates = [
      { key: 'python', label: 'Python', testCode: 'print(1)' },
      { key: 'javascript', label: 'JavaScript', testCode: 'console.log(1)' },
      { key: 'cpp', label: 'C++', testCode: 'int main() { return 0; }' },
      { key: 'java', label: 'Java', testCode: 'public class Main { public static void main(String[] args) {} }', compilerOptions: "-J-Xms16m -J-Xmx32m -J-XX:+UseSerialGC -J-XX:MaxMetaspaceSize=32m -J-XX:CompressedClassSpaceSize=16m -J-XX:ReservedCodeCacheSize=16m" },
      { key: 'c', label: 'C', testCode: 'int main() { return 0; }' },
      { key: 'csharp', label: 'C#', testCode: 'public class Program { public static void Main() {} }' },
      { key: 'go', label: 'Go', testCode: 'package main\nfunc main() {}' },
      { key: 'rust', label: 'Rust', testCode: 'fn main() {}' },
      { key: 'php', label: 'PHP', testCode: '<?php echo 1;' },
      { key: 'ruby', label: 'Ruby', testCode: 'puts 1' },
      { key: 'swift', label: 'Swift', testCode: 'print(1)' },
      { key: 'typescript', label: 'TypeScript', testCode: 'console.log(1)' },
      { key: 'shell', label: 'Bash', testCode: 'echo 1' },
      { key: 'kotlin', label: 'Kotlin', testCode: 'fun main() {}' },
      { key: 'scala', label: 'Scala', testCode: 'object Main { def main(args: Array[String]): Unit = {} }' },
      { key: 'lua', label: 'Lua', testCode: 'print(1)' },
      { key: 'perl', label: 'Perl', testCode: 'print 1;' },
      { key: 'r', label: 'R', testCode: 'cat(1)' }
    ];

    const tested = [];
    const submissions = [];

    const postPromises = candidates.map(async (c) => {
      let searchStr = c.key.toLowerCase();
      if (searchStr === 'cpp') searchStr = 'c++';
      if (searchStr === 'csharp') searchStr = 'c#';
      if (searchStr === 'shell') searchStr = 'bash';
      const found = availableLangs.find(l => l.name.toLowerCase().includes(searchStr));
      if (!found) return;

      const langId = found.id;

      try {
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) {
          headers['X-Auth-Token'] = apiKey;
        }
        const res = await fetchWithTimeout(`${apiUrl}/submissions?base64_encoded=false`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            source_code: c.testCode,
            language_id: langId,
            compiler_options: c.compilerOptions || ""
          })
        }, 3000);

        if (res.ok) {
          const body = await res.json();
          if (body.token) {
            submissions.push({ key: c.key, label: c.label, token: body.token });
          }
        }
      } catch (err) {
        console.warn(`Failed to submit test for ${c.label}:`, err.message);
      }
    });

    await Promise.all(postPromises);

    if (submissions.length === 0) {
      const errMsg = "No working compiler languages are currently available.";
      setCompilerError(errMsg);
      setWorkingLanguages([]);
      try {
        sessionStorage.setItem('compiler_error', errMsg);
      } catch (e) { }
      setTestingLangs(false);
      return;
    }

    // Wait 3.0 seconds for Judge0 queue execution
    await new Promise(resolve => setTimeout(resolve, 3000));

    const getPromises = submissions.map(async (sub) => {
      try {
        const headers = {};
        if (apiKey) {
          headers['X-Auth-Token'] = apiKey;
        }
        const res = await fetchWithTimeout(`${apiUrl}/submissions/${sub.token}?base64_encoded=false`, { headers }, 3000);
        if (res.ok) {
          const body = await res.json();
          const statusId = body.status?.id;
          if (statusId === 3) {
            tested.push({ value: sub.key, label: sub.label });
          } else {
            console.log(`Language ${sub.label} compilation status is ${statusId} (${body.status?.description}), skipping.`);
          }
        }
      } catch (err) {
        console.warn(`Failed to query status for ${sub.label}:`, err.message);
      }
    });

    await Promise.all(getPromises);

    if (tested.length === 0) {
      const errMsg = "No working compiler languages are currently available.";
      setCompilerError(errMsg);
      setWorkingLanguages([]);
      try {
        sessionStorage.setItem('compiler_error', errMsg);
      } catch (e) { }
    } else {
      const order = {
        python: 1,
        javascript: 2,
        cpp: 3,
        java: 4,
        c: 5,
        csharp: 6,
        go: 7,
        rust: 8,
        php: 9,
        ruby: 10,
        swift: 11,
        typescript: 12,
        shell: 13,
        kotlin: 14,
        scala: 15,
        lua: 16,
        perl: 17,
        r: 18
      };
      tested.sort((a, b) => (order[a.value] || 99) - (order[b.value] || 99));
      setWorkingLanguages(tested);
      setCompilerError(null);
      try {
        sessionStorage.setItem('compiler_working_languages', JSON.stringify(tested));
      } catch (e) { }
    }
    setTestingLangs(false);
  }, []);

  // React.useEffect(() => {
  //   if (exam.paper?.compiler_settings) {
  //     testLanguages(exam.paper.compiler_settings);
  //   }
  // }, [testLanguages, exam.paper?.compiler_settings]);

  // Convert hook notification messages to toasts
  React.useEffect(() => {
    if (exam.notificationMessage) {
      setToast({ message: exam.notificationMessage.message, type: exam.notificationMessage.type || 'info' });
      exam.clearNotification();
    }
  }, [exam.notificationMessage]);

  const activeSection = exam.activeSectionId !== null
    ? exam.sections.find(s => s.paper_section_id === exam.activeSectionId)
    : null;

  const currentQ = activeSection?.questions?.[exam.currentQuestionIdx];
  const currentQId = currentQ?.paper_question_id;

  const isCustomApiOnlyQuestion = React.useMemo(() => {
    if (!currentQ || !currentQ.supported_languages || currentQ.supported_languages.length === 0) return false;
    return currentQ.supported_languages.every(l => l.execution_engine === 'custom_api');
  }, [currentQ]);

  const getQuestionWorkingLanguages = React.useCallback(() => {
    const isSql = currentQ?.type_code === 'SQL_QUERY';
    if (isSql) {
      return [{ label: 'SQL', value: 'sql', monaco_language_id: 'sql' }];
    }
    if (!currentQ || !currentQ.supported_languages || currentQ.supported_languages.length === 0) {
      return [];
    }

    return currentQ.supported_languages.map(l => ({
      label: l.label, // runtime_name
      value: l.code,  // runtime_code
      monaco_language_id: l.monaco_language_id,
      judge0_language_id: l.judge0_language_id
    }));
  }, [currentQ]);

  const getEditorValue = React.useCallback(() => {
    if (!currentQId) return '';
    const ansVal = exam.unsavedAnswers[currentQId] || { answer_json: null, answer_text: '' };
    if (ansVal.answer_text && ansVal.answer_text.trim() !== '') {
      return ansVal.answer_text;
    }
    const isSql = currentQ?.type_code === 'SQL_QUERY';
    if (isSql) {
      const config = getParsedConfig(currentQ);
      return config?.starter_sql || "-- Write your SQL query here\n";
    }
    const activeLangs = getQuestionWorkingLanguages();
    const defaultLang = activeLangs[0]?.value || 'python';
    const currentLang = ansVal.answer_json?.[0] || defaultLang;
    const currentLangObj = activeLangs.find(l => l.value === currentLang);
    const label = (currentLangObj?.label || '').toLowerCase();
    const monacoId = (currentLangObj?.monaco_language_id || '').toLowerCase();
    const code = currentLang.toLowerCase();

    const config = getParsedConfig(currentQ);
    if (config?.templates) {
      const templates = config.templates;
      const matchedKey = Object.keys(templates).find(k => {
        const keyLower = k.toLowerCase();
        return keyLower.includes(code) || code.includes(keyLower) ||
               keyLower.includes(monacoId) || monacoId.includes(keyLower) ||
               keyLower.includes(label) || label.includes(keyLower);
      });
      if (matchedKey) {
        return templates[matchedKey];
      }
    }
    return '';
  }, [currentQId, exam.unsavedAnswers, currentQ, getQuestionWorkingLanguages]);

  const getTemplateForLanguage = React.useCallback((lang) => {
    if (!currentQ) return '';
    const isSql = currentQ?.type_code === 'SQL_QUERY';
    if (isSql) {
      const config = getParsedConfig(currentQ);
      return config?.starter_sql || "-- Write your SQL query here\n";
    }
    const config = getParsedConfig(currentQ);
    if (config?.templates && lang) {
      const templates = config.templates;
      const activeLangs = getQuestionWorkingLanguages();
      const currentLangObj = activeLangs.find(l => l.value === lang);
      const label = (currentLangObj?.label || '').toLowerCase();
      const monacoId = (currentLangObj?.monaco_language_id || '').toLowerCase();
      const code = lang.toLowerCase();

      const matchedKey = Object.keys(templates).find(k => {
        const keyLower = k.toLowerCase();
        return keyLower.includes(code) || code.includes(keyLower) ||
               keyLower.includes(monacoId) || monacoId.includes(keyLower) ||
               keyLower.includes(label) || label.includes(keyLower);
      });
      if (matchedKey) {
        return templates[matchedKey];
      }
    }
    return '';
  }, [currentQ, getQuestionWorkingLanguages]);

  const hasModifiedCode = React.useCallback(() => {
    if (!currentQId) return false;
    const ansVal = exam.unsavedAnswers[currentQId] || { answer_json: null, answer_text: '' };
    const activeLangs = getQuestionWorkingLanguages();
    const defaultLang = activeLangs[0]?.value || 'python';
    const currentLang = ansVal.answer_json?.[0] || defaultLang;

    const currentText = ansVal.answer_text || '';
    if (!currentText.trim()) return false;

    const templateText = getTemplateForLanguage(currentLang);
    const normCurrent = currentText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    const normTemplate = templateText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    return normCurrent !== normTemplate;
  }, [currentQId, exam.unsavedAnswers, getQuestionWorkingLanguages, getTemplateForLanguage]);

  const handleDropdownLanguageChange = (qId, targetLang) => {
    if (hasModifiedCode()) {
      setPendingLangChange({ qId, targetLang });
    } else {
      exam.handleLanguageChange(qId, targetLang);
      const newTemplate = getTemplateForLanguage(targetLang);
      exam.handleTextChange(qId, newTemplate);
    }
  };

  const cancelLanguageChange = () => {
    setPendingLangChange(null);
  };

  const confirmLanguageChange = () => {
    if (pendingLangChange) {
      const { qId, targetLang } = pendingLangChange;
      exam.handleLanguageChange(qId, targetLang);
      const newTemplate = getTemplateForLanguage(targetLang);
      exam.handleTextChange(qId, newTemplate);
      setPendingLangChange(null);
    }
  };

  React.useEffect(() => {
    setPendingLangChange(null);
  }, [currentQId, exam.activeSectionId]);

  React.useEffect(() => {
    setIsLangDropdownOpen(false);
  }, [currentQId]);

  React.useEffect(() => {
    setCompilerResult(null);
    setCompiling(false);
    setSelectedResultCaseIdx(0);
  }, [exam.activeSectionId, exam.currentQuestionIdx]);

  const runCode = async () => {
    if (!currentQ) return;
    setCompiling(true);
    setCompilerResult(null);
    setSelectedResultCaseIdx(0);

    const qId = currentQ.paper_question_id;
    const ansVal = exam.unsavedAnswers[qId] || { answer_json: null, answer_text: '' };
    const lang = ansVal.answer_json?.[0] || (getQuestionWorkingLanguages()[0]?.value || 'python');
    const code = getEditorValue();

    const apiUrl = exam.paper?.compiler_settings?.api_url || 'http://192.168.0.98:2358';
    const apiKey = exam.paper?.compiler_settings?.api_key || '';
    const executionTimeoutSec = exam.paper?.compiler_settings?.execution_timeout_sec || '10';
    const memoryLimitMb = exam.paper?.compiler_settings?.memory_limit_mb || '512';
    const cpuTimeLimit = parseFloat(executionTimeoutSec) || 10;
    const memoryLimit = parseFloat(memoryLimitMb) ? parseFloat(memoryLimitMb) * 1000 : 512 * 1000;

    const testCasesToRun = [];
    if (currentQ.sample_test_cases && currentQ.sample_test_cases.length > 0) {
      currentQ.sample_test_cases.forEach((tc, idx) => {
        testCasesToRun.push({
          id: idx + 1,
          stdin: tc.input_data || '',
          expected_output: tc.expected_output || ''
        });
      });
    }

    try {
      const matchedSuppLang = currentQ.supported_languages?.find(sl => {
        const slCode = (sl.code || '').toLowerCase();
        return slCode.includes(lang.toLowerCase()) || lang.toLowerCase().includes(slCode);
      });

      if (matchedSuppLang && matchedSuppLang.execution_engine === 'custom_api') {
        try {
          const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
          const payloadCases = testCasesToRun.map(tc => ({
            input_data: tc.stdin,
            expected_output: tc.expected_output
          }));

          const response = await fetch(`${baseUrl}/frontend/assessment-candidate-papers/exam/${url_key}/run-node-code`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({
              code,
              testCases: payloadCases,
              configJson: currentQ.config_json
            })
          });

          if (!response.ok) {
            throw new Error(`Compiler execution error status ${response.status}`);
          }

          const resData = await response.json();
          if (resData.success && resData.data) {
            const runResults = resData.data.cases.map((c, idx) => ({
              id: idx + 1,
              stdin: c.stdin,
              expected_output: c.expected,
              stdout: c.stdout,
              stderr: c.stderr,
              compile_output: '',
              message: '',
              status: { description: c.status, id: c.status === 'Accepted' ? 3 : 4 },
              passed: c.passed
            }));
            setCompilerResult(runResults);
            setCompiling(false);
          } else {
            throw new Error(resData.message || "Failed to execute code on backend");
          }
        } catch (err) {
          console.error("Custom compiler execution error:", err);
          setCompilerResult(testCasesToRun.map(tc => ({
            id: tc.id,
            stdin: tc.stdin,
            expected_output: tc.expected_output,
            stdout: '',
            stderr: err.message || 'Execution failed',
            compile_output: '',
            message: 'Compilation Failed',
            status: { description: 'Runtime Error', id: 4 },
            passed: false
          })));
          setCompiling(false);
        }
        return;
      }

      const languageId = matchedSuppLang?.judge0_language_id || await getLanguageId(lang, apiUrl, apiKey);
      const monacoLang = matchedSuppLang?.monaco_language_id || 'python';

      let compilerOptions = "";
      if (monacoLang === 'java') {
        compilerOptions = "-J-Xms16m -J-Xmx32m -J-XX:+UseSerialGC -J-XX:MaxMetaspaceSize=32m -J-XX:CompressedClassSpaceSize=16m -J-XX:ReservedCodeCacheSize=16m";
      }

      // Submit all submissions in parallel
      const submitPromises = testCasesToRun.map(async (tc) => {
        const isSql = lang === 'sql' || currentQ.type_code === 'SQL_QUERY';
        const parsedConfig = getParsedConfig(currentQ);
        const wrappedSource = isSql
          ? `.headers on\n.mode list\n.separator "|"\n\n${parsedConfig?.schema_sql || ''}\n\n${tc.stdin || ''}\n\n${code}`
          : wrapCode(code, monacoLang, currentQ.config_json);
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) {
          headers['X-Auth-Token'] = apiKey;
        }
        const response = await fetch(`${apiUrl}/submissions?base64_encoded=false`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            source_code: wrappedSource,
            language_id: languageId,
            stdin: isSql ? '' : tc.stdin,
            cpu_time_limit: cpuTimeLimit,
            memory_limit: memoryLimit,
            compiler_options: compilerOptions
          })
        });

        if (!response.ok) {
          throw new Error(`Compiler returned status ${response.status}`);
        }

        const { token } = await response.json();
        return { ...tc, token };
      });

      const submissions = await Promise.all(submitPromises);

      let attempts = 0;
      const maxAttempts = 15;

      const poll = async () => {
        if (attempts >= maxAttempts) {
          setCompilerResult(submissions.map(sub => ({
            ...sub,
            status: { id: 5, description: 'Time Limit Exceeded' },
            stderr: 'Execution timed out on the client side after 15 seconds.',
            passed: false
          })));
          setCompiling(false);
          return;
        }

        try {
          const checkPromises = submissions.map(async (sub) => {
            if (sub.result) return sub;

            const headers = {};
            if (apiKey) {
              headers['X-Auth-Token'] = apiKey;
            }
            const pollRes = await fetch(`${apiUrl}/submissions/${sub.token}?base64_encoded=false`, { headers });
            if (pollRes.ok) {
              const result = await pollRes.json();
              if (result.status && result.status.id <= 2) {
                return sub;
              } else {
                const actual = (result.stdout || '').trim();
                const expected = (sub.expected_output || '').trim();
                const config = getParsedConfig(currentQ);
                const isSql = lang === 'sql' || currentQ.type_code === 'SQL_QUERY';
                const returnType = isSql ? 'sql' : (config?.return_type || 'integer');
                const configOptions = {
                  order_matters: Boolean(config?.order_matters),
                  check_column_names: Boolean(config?.check_column_names),
                  float_tolerance: typeof config?.float_tolerance === 'number' ? config.float_tolerance : 1e-6
                };
                const passed = result.status?.id === 3 && compareOutputs(actual, expected, returnType, configOptions);
                return { ...sub, result, passed };
              }
            } else {
              throw new Error(`Polling status failed: ${pollRes.status}`);
            }
          });

          const updatedSubmissions = await Promise.all(checkPromises);
          const allFinished = updatedSubmissions.every(sub => sub.result !== undefined);

          if (allFinished) {
            setCompilerResult(updatedSubmissions.map(sub => ({
              id: sub.id,
              stdin: sub.stdin,
              expected_output: sub.expected_output,
              stdout: sub.result.stdout,
              stderr: sub.result.stderr,
              compile_output: sub.result.compile_output,
              message: sub.result.message,
              status: sub.result.status,
              passed: sub.passed
            })));
            setCompiling(false);
          } else {
            attempts++;
            updatedSubmissions.forEach((sub, idx) => {
              if (sub.result) {
                submissions[idx] = sub;
              }
            });
            setTimeout(poll, 1000);
          }
        } catch (pollErr) {
          console.error("Polling error:", pollErr);
          setCompilerResult([{
            id: 1,
            status: { id: 13, description: 'Connection Error' },
            stderr: pollErr.message || 'Error occurred while checking execution status.',
            passed: false
          }]);
          setCompiling(false);
        }
      };

      setTimeout(poll, 1000);

    } catch (err) {
      console.error('Compilation error:', err);
      setCompilerResult([{
        id: 1,
        status: { id: 13, description: 'Connection Error' },
        stderr: err.message || 'Failed to connect to compiler',
        passed: false
      }]);
      setCompiling(false);
    }
  };

  const isReadOnly = exam.paper?.candidate_paper?.can_modify_answers === false || exam.paper?.candidate_paper?.can_modify_answers === 0;
  const isActiveSecTimed = activeSection && activeSection.fixed_time === 1;
  const isSectionViewOnly = isReadOnly || (isActiveSecTimed && exam.activeSectionViewOnly);

  const candidatePaperId = exam.paper?.candidate_paper?.candidate_paper_id;

  // ── Violation Tracking ──────────────────────────────────────────────────
  // Exam is "active" when paper is loaded, not read-only, and not yet submitted
  const isExamActive = !!exam.paper && !isReadOnly && !exam.submitSuccess;
  const [violationLock, setViolationLock] = React.useState(false);
  const [violationWarning, setViolationWarning] = React.useState(null); // { code, count, threshold }
  const [showPopupInstructions, setShowPopupInstructions] = React.useState(false);

  const [devTab, setDevTab] = React.useState('rules'); // 'rules' or 'logs'
  const [devPanelPos, setDevPanelPos] = React.useState({ bottom: 16, right: 16 });
  const devDragRef = React.useRef(null); // { startX, startY, startRight, startBottom }

  const handleDevDragStart = React.useCallback((e) => {
    e.preventDefault();
    devDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startRight: devPanelPos.right,
      startBottom: devPanelPos.bottom
    };
    const onMouseMove = (me) => {
      const dx = me.clientX - devDragRef.current.startX;
      const dy = me.clientY - devDragRef.current.startY;
      setDevPanelPos({
        right: Math.max(0, devDragRef.current.startRight - dx),
        bottom: Math.max(0, devDragRef.current.startBottom - dy)
      });
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      devDragRef.current = null;
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [devPanelPos]);


  const handleViolationWarning = React.useCallback((code, count, threshold) => {
    setViolationWarning({ code, count, threshold });
  }, []);

  const handleViolationLock = React.useCallback((code, count, threshold) => {
    setViolationLock(true);
    setToast({ message: `Your exam window has been locked due to repeated violations (${code.replace(/_/g, ' ')}). Contact the proctor to continue.`, type: 'error' });
  }, []);

  const handleViolationAutoSubmit = React.useCallback((code, count, threshold) => {
    // Force auto-submit without modal
    exam.forceSubmit('disqualified');
  }, [exam]);

  const { devLog, config, handleViolation } = useExamViolations(
    url_key,
    isExamActive,
    handleViolationWarning,
    handleViolationLock,
    handleViolationAutoSubmit
  );

  const hasCameraRule = React.useMemo(() => {
    if (!config?.rules) return false;
    const cameraCodes = ['CAMERA_DENIED', 'CAMERA_DISCONNECTED', 'MULTIPLE_FACE_DETECTED', 'NO_FACE_DETECTED'];
    return cameraCodes.some(code => !!config.rules[code]);
  }, [config]);

  // Fullscreen re-entry: show prompt if FULLSCREEN_EXIT rule is enabled but not in fullscreen
  // (e.g. after page refresh — browser always exits API fullscreen on reload)
  const [showFullscreenReEntry, setShowFullscreenReEntry] = React.useState(false);

  React.useEffect(() => {
    if (!isExamActive || !config?.rules?.['FULLSCREEN_EXIT']) return;
    const isInFullscreen = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
    if (!isInFullscreen) {
      setShowFullscreenReEntry(true);
    }
  }, [isExamActive, config]);

  const handleReEnterFullscreen = () => {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (req) {
      req.call(el).catch(() => { }).finally(() => setShowFullscreenReEntry(false));
    } else {
      setShowFullscreenReEntry(false);
    }
  };

  React.useEffect(() => {
    if (exam.submitSuccess || violationLock) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
      if (exit && (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)) {
        exit.call(document).catch((err) => console.warn('[Fullscreen] Exit failed:', err));
      }
    }
  }, [exam.submitSuccess, violationLock]);

  // ────────────────────────────────────────────────────────────────────────

  const [visitedQs, setVisitedQs] = React.useState(new Set());
  const [showSkipConfirm, setShowSkipConfirm] = React.useState(false);
  const [pendingNav, setPendingNav] = React.useState(null);
  const [showReviewConfirm, setShowReviewConfirm] = React.useState(false);

  const handleSkip = () => {
    if (activeSection) {
      const q = activeSection.questions[exam.currentQuestionIdx];
      if (q && exam.isQuestionDirty(q.paper_question_id)) {
        setPendingNav({ type: 'next' });
        setShowSkipConfirm(true);
        return;
      }
    }
    exam.setCurrentQuestionIdx(prev => Math.min(prev + 1, activeSection.questions.length - 1));
  };

  const handleBack = () => {
    if (activeSection) {
      const q = activeSection.questions[exam.currentQuestionIdx];
      if (q && exam.isQuestionDirty(q.paper_question_id)) {
        setPendingNav({ type: 'prev' });
        setShowSkipConfirm(true);
        return;
      }
    }
    exam.setCurrentQuestionIdx(prev => Math.max(prev - 1, 0));
  };

  const handleGridClick = async (targetSectionId, targetQIdx, isSelected, isEnabled) => {
    if (!isEnabled) return;
    if (activeSection) {
      const q = activeSection.questions[exam.currentQuestionIdx];
      if (q && exam.isQuestionDirty(q.paper_question_id)) {
        setPendingNav({ type: 'grid', targetSectionId, targetQIdx, isSelected, isEnabled });
        setShowSkipConfirm(true);
        return;
      }
    }
    if (!isSelected) {
      await exam.startSection(targetSectionId, targetQIdx);
    } else {
      exam.setCurrentQuestionIdx(targetQIdx);
    }
  };

  const handleSectionClick = async (targetSectionId, isSelected, isEnabled) => {
    if (!isEnabled || isSelected) return;
    if (activeSection) {
      const q = activeSection.questions[exam.currentQuestionIdx];
      if (q && exam.isQuestionDirty(q.paper_question_id)) {
        setPendingNav({ type: 'section', targetSectionId, isEnabled });
        setShowSkipConfirm(true);
        return;
      }
    }
    await exam.startSection(targetSectionId);
  };

  const executePendingNav = async () => {
    setShowSkipConfirm(false);
    if (!pendingNav) return;
    const { type, targetSectionId, targetQIdx, isSelected } = pendingNav;
    setPendingNav(null);

    if (type === 'next') {
      exam.setCurrentQuestionIdx(prev => Math.min(prev + 1, activeSection.questions.length - 1));
    } else if (type === 'prev') {
      exam.setCurrentQuestionIdx(prev => Math.max(prev - 1, 0));
    } else if (type === 'grid') {
      if (!isSelected) {
        await exam.startSection(targetSectionId, targetQIdx, true);
      } else {
        exam.setCurrentQuestionIdx(targetQIdx);
      }
    } else if (type === 'section') {
      await exam.startSection(targetSectionId, null, true);
    }
  };

  // Load visited questions when paper ID is loaded
  React.useEffect(() => {
    if (candidatePaperId) {
      try {
        const saved = localStorage.getItem(`visited_qs_${candidatePaperId}`);
        if (saved) {
          setVisitedQs(new Set(JSON.parse(saved)));
        }
      } catch (err) {
        console.error('Failed to load visited questions:', err);
      }
    }
  }, [candidatePaperId]);

  // Save visited questions to localStorage on update
  React.useEffect(() => {
    if (candidatePaperId && visitedQs.size > 0) {
      try {
        localStorage.setItem(`visited_qs_${candidatePaperId}`, JSON.stringify(Array.from(visitedQs)));
      } catch (err) {
        console.error('Failed to save visited questions:', err);
      }
    }
  }, [visitedQs, candidatePaperId]);

  // Track currently viewed question as visited
  React.useEffect(() => {
    if (activeSection) {
      const q = activeSection.questions[exam.currentQuestionIdx];
      if (q && !visitedQs.has(q.paper_question_id)) {
        setVisitedQs(prev => {
          const next = new Set(prev);
          next.add(q.paper_question_id);
          return next;
        });
      }
    }
  }, [exam.currentQuestionIdx, exam.activeSectionId, activeSection]);

  // Handle URL errors or entry failures
  if (exam.validationError) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex flex-col font-sans relative">
        <div className="absolute inset-0 bg-gradient-to-br from-black/5 to-black/20 pointer-events-none z-0"></div>
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-6 shadow-2xl relative overflow-hidden z-10">
            <div className="mx-auto w-16 h-16 bg-red-50 border border-red-100 rounded-2xl flex items-center justify-center text-red-500 shadow-sm">
              <AlertTriangle className="h-8 w-8 animate-bounce" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Exam Entry Restricted</h1>
              <p className="text-sm text-slate-500 leading-relaxed">{exam.validationError}</p>
            </div>
            <Button
              onClick={() => navigate('/home')}
              variant="primary"
              size="lg"
              className="w-full shadow-md shadow-orange-500/20"
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
        <div className="relative z-10">
          <Footer />
        </div>
      </div>
    );
  }

  // Submission complete screen
  if (exam.submitSuccess) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex flex-col font-sans relative">
        <div className="absolute inset-0 bg-gradient-to-br from-black/5 to-black/20 pointer-events-none z-0"></div>
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-6 shadow-2xl relative overflow-hidden z-10">
            <div className="mx-auto w-16 h-16 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-center text-emerald-500 shadow-sm">
              <CheckCircle className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-black">Exam Completed</h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                Your exam paper has been submitted successfully. Thank you for your attempt. You may close this window.
              </p>
            </div>
            <Button
              onClick={() => navigate('/home')}
              variant="primary"
              size="lg"
              className="w-full shadow-md "
            >
              Go to Home
            </Button>
          </div>
        </div>
        <div className="relative z-10">
          <Footer />
        </div>
      </div>
    );
  }

  if (exam.loading && !exam.paper) {
    return <OverlayLoader message="Initializing secure exam window..." />;
  }

  if (!exam.paper) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex items-center justify-center">
        <p className="text-slate-600 animate-pulse text-sm font-semibold">Loading paper configuration...</p>
      </div>
    );
  }

  if (exam.activeSectionId !== null && !activeSection) {
    return (
      <div className="min-h-screen bg-[#EEEEEE] flex items-center justify-center">
        <p className="text-slate-600 animate-pulse text-sm font-semibold">Loading active section...</p>
      </div>
    );
  }

  const activeStats = activeSection ? exam.getActiveSectionStats() : null;
  const sectionTotalMarks = activeSection ? activeSection.questions.reduce((sum, q) => sum + (Number(q.assigned_marks) || 0), 0) : 0;
  const isSqlQuery = currentQ?.type_code === 'SQL_QUERY';
  const isSplitLayout = isSqlQuery || currentQ?.type_code === 'CODING';
  const isMcq = currentQ?.type_code === 'MCQ_SINGLE' || currentQ?.type_code === 'MCQ_MULTI';
  const isFullHeight = isSplitLayout || isMcq;



  return (
    <div className="min-h-screen w-full bg-[#EEEEEE] text-slate-800 flex flex-col overflow-y-auto font-sans relative">

      {/* ── Violation Lock Screen Overlay ────────────────────────────── */}
      {violationLock && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="max-w-md w-full mx-4 bg-white rounded-3xl p-8 text-center space-y-5 shadow-2xl border border-red-200">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Exam Window Locked</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your exam has been locked due to repeated security violations.
              Please contact the proctor or invigilator to unlock your session.
            </p>
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 font-semibold">
              Do not close this window. Your answers are saved.
            </div>
          </div>
        </div>
      )}



      {/* ── Fullscreen Re-entry Overlay (after refresh) ──────────────── */}
      {showFullscreenReEntry && (
        <div className="fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="max-w-sm w-full mx-4 bg-slate-900 rounded-2xl p-8 text-center space-y-5 shadow-2xl border border-slate-700">
            <div className="mx-auto w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V6a2 2 0 012-2h2M4 16v2a2 2 0 002 2h2m8-16h2a2 2 0 012 2v2m0 8v2a2 2 0 01-2 2h-2" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-tight mb-2">Return to Fullscreen</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Your exam requires fullscreen mode.<br />
                Please re-enter fullscreen to continue.
              </p>
            </div>
            <button
              onClick={handleReEnterFullscreen}
              className="w-full py-3 px-6 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white font-bold text-sm rounded-xl transition-all duration-150 shadow-lg shadow-orange-500/30"
            >
              Re-enter Fullscreen & Continue →
            </button>
          </div>
        </div>
      )}



      {/* Main Central Layout Wrapper */}
      <main className="flex-1 w-full max-w-none px-6 py-8 space-y-6 relative z-10 flex flex-col min-h-0">

        {/* Validation Warning Banner */}
        {exam.validationWarning && (
          <div className="bg-rose-50 border-2 border-rose-200 rounded-3xl p-4 sm:p-5 shadow-lg flex gap-3 text-sm text-rose-700 leading-relaxed animate-pulse">
            <AlertTriangle className="h-6 w-6 text-rose-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-rose-950 block uppercase tracking-wider mb-1">Required Action</span>
              {exam.validationWarning}
            </div>
          </div>
        )}

        {/* Violation Warning Banner */}
        {violationWarning && !violationLock && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-4 sm:p-5 shadow-lg flex gap-3 text-sm text-amber-800 leading-relaxed">
            <AlertTriangle className="h-6 w-6 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-950 block uppercase tracking-wider mb-1">Security Warning</span>
              Suspicious activity detected ({violationWarning.code.replace(/_/g, ' ')}).
              Violation {violationWarning.count} of {violationWarning.threshold} allowed.
              Further violations may lock or auto-submit your exam.
            </div>
            <button
              onClick={() => setViolationWarning(null)}
              className="ml-auto flex-shrink-0 text-amber-400 hover:text-amber-600 font-bold text-lg leading-none"
              aria-label="Dismiss warning"
            >&times;</button>
          </div>
        )}

        <div className={`flex flex-col md:flex-row gap-6 w-full ${isFullHeight ? 'items-start h-auto min-h-[calc(100vh-160px)]' : 'h-[calc(100vh-160px)] min-h-[550px]'}`}>
          {/* Left Column: Paper info and Sections list */}
          <div className={`w-full md:w-[400px] flex-shrink-0 bg-white border border-slate-200/50 rounded-[24px] p-6 shadow-[0_4px_4px_rgba(0,0,0,0.1)] flex flex-col justify-between overflow-y-auto ${isFullHeight ? 'md:sticky md:top-8 md:h-[calc(100vh-64px)]' : ''}`}>
            <div className="space-y-6">
              {/* Paper overview */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '0px',
                gap: '8px',
                width: '100%',
                flex: 'none',
                order: 0,
                flexGrow: 0
              }}>
                {/* Paper Title */}
                <h1 style={{
                  fontFamily: "'Inter', sans-serif",
                  fontStyle: 'normal',
                  fontWeight: 800,
                  fontSize: '20px',
                  lineHeight: '25px',
                  display: 'flex',
                  alignItems: 'center',
                  letterSpacing: '-0.5px',
                  color: '#0F172A',
                  margin: 0,
                  flex: 'none',
                  order: 0,
                  alignSelf: 'stretch',
                  flexGrow: 0
                }}>
                  {exam.paper.assessment_paper?.assessment_title || exam.paper.question_paper.title}
                </h1>
                {/* Candidate details container */}
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '0px',
                  flex: 'none',
                  order: 1,
                  alignSelf: 'stretch',
                  flexGrow: 0
                }}>
                  {/* Name container */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '0px',
                    flex: 'none',
                    order: 0,
                    alignSelf: 'stretch',
                    flexGrow: 0
                  }}>
                    <span style={{
                      fontFamily: "'Inter', sans-serif",
                      fontStyle: 'normal',
                      fontWeight: 600,
                      fontSize: '14px',
                      lineHeight: '17px',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#475569',
                      flex: 'none',
                      order: 0,
                      flexGrow: 0
                    }}>
                      {exam.paper.candidate_paper?.candidate_name || '—'}
                    </span>
                  </div>
                  {/* Email container */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '0px',
                    flex: 'none',
                    order: 1,
                    alignSelf: 'stretch',
                    flexGrow: 0
                  }}>
                    <span style={{
                      fontFamily: "'Inter', sans-serif",
                      fontStyle: 'normal',
                      fontWeight: 400,
                      fontSize: '12px',
                      lineHeight: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      color: '#64748B',
                      flex: 'none',
                      order: 0,
                      flexGrow: 0,
                      wordBreak: 'break-all'
                    }}>
                      {exam.paper.candidate_paper?.candidate_email || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sections List */}
              <div className="space-y-3">
                <div className="flex justify-between items-center pr-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Exam Sections</span>

                  {/* Instructions Button */}
                  <button
                    onClick={() => setShowPopupInstructions(true)}
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      justifyContent: 'center',
                      alignItems: 'center',
                      padding: '0px',
                      gap: '4px',
                      width: '102px',
                      height: '16px',
                      flex: 'none',
                      order: 1,
                      flexGrow: 0,
                      cursor: 'pointer',
                      background: 'none',
                      border: 'none',
                      outline: 'none',
                      userSelect: 'none'
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flex: 'none', order: 0, flexGrow: 0 }}>
                      <circle cx="8" cy="8" r="6.66667" stroke="#94A3B8" strokeWidth="1.33333" />
                      <path d="M8 8V10.6667" stroke="#94A3B8" strokeWidth="1.33333" strokeLinecap="round" />
                      <path d="M8 5.33333V5.33733" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    <span style={{
                      width: '82px',
                      height: '15px',
                      fontFamily: "'Inter', sans-serif",
                      fontStyle: 'normal',
                      fontWeight: 700,
                      fontSize: '10px',
                      lineHeight: '15px',
                      display: 'flex',
                      alignItems: 'center',
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                      color: '#94A3B8',
                      flex: 'none',
                      order: 1,
                      flexGrow: 0
                    }}>
                      Instructions
                    </span>
                  </button>
                </div>
                <div className="space-y-2">
                  {exam.sections.map((section, idx) => {
                    const sectionId = section.paper_section_id;
                    const isSelected = exam.activeSectionId === sectionId;
                    const isEnabled = exam.isSectionEnabled(sectionId);
                    const isCompleted = exam.completedSections.includes(sectionId) || exam.sectionStatuses[sectionId]?.is_blocked === 1;

                    return (
                      <div
                        key={sectionId}
                        onClick={() => handleSectionClick(sectionId, isSelected, isEnabled)}
                        className={`p-4 bg-white rounded-[16px] border transition-all flex flex-col items-stretch gap-2 relative ${!isEnabled
                          ? 'opacity-40 cursor-not-allowed border-slate-200'
                          : isSelected
                            ? 'border-l-4 border-[#F97316] cursor-pointer'
                            : isCompleted
                              ? 'border-l-4 border-emerald-500 bg-emerald-50/10 hover:border-emerald-600 hover:bg-emerald-50/20 cursor-pointer'
                              : 'border-[#E2E8F0] hover:border-orange-300 hover:bg-slate-50/30 cursor-pointer'
                          }`}
                      >

                        <div className="flex justify-between items-start gap-3 w-full">
                          <div className="pl-1 space-y-1">
                            <h3 className="font-bold text-[#1E293B] text-sm">{section.name}</h3>
                            <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] text-[#94A3B8] font-semibold">
                              <span>{section.questions?.length || 0} Questions</span>
                              {section.fixed_time === 1 && section.max_allowed_minutes ? (
                                <>
                                  <span>•</span>
                                  <span>{section.max_allowed_minutes} Mins</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                          {/* Spent time badge — shown on right when section is NOT selected and has status */}
                          {(section.fixed_time === 1 && !isSelected && exam.sectionStatuses[sectionId]) ? (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              background: '#ECFDF5',
                              border: '1px solid #047857',
                              borderRadius: '8px',
                              padding: '6px 10px',
                              height: '28px',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: '#047857',
                              flexShrink: 0,
                              whiteSpace: 'nowrap'
                            }}>
                              <Timer style={{ width: '13px', height: '13px', color: '#047857', flexShrink: 0 }} />
                              Spent: {formatTimeSpent(exam.sectionStatuses[sectionId]?.time_consumed_seconds)}
                            </span>
                          ) : null}
                          {/* Section timer badge — shown when section IS selected and has fixed time */}
                          {(section.fixed_time === 1 && isSelected && exam.sectionTimeLeft !== null) ? (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              background: exam.sectionTimeLeft < 60 ? '#FEF2F2' : '#FFF4ED',
                              border: exam.sectionTimeLeft < 60 ? '2px solid #EF4444' : '2px solid #F97316',
                              borderRadius: '8px',
                              padding: '6px 10px',
                              height: '28px',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: exam.sectionTimeLeft < 60 ? '#991B1B' : '#431407',
                              flexShrink: 0,
                              whiteSpace: 'nowrap'
                            }}>
                              <Timer style={{ width: '13px', height: '13px', color: exam.sectionTimeLeft < 60 ? '#EF4444' : '#F97316', flexShrink: 0 }} />
                              {exam.formatTimeLeft(exam.sectionTimeLeft)}
                            </span>
                          ) : null}
                        </div>

                        {/* Questions Position Boxes Grid */}
                        {section.questions && section.questions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {section.questions.map((q, qIdx) => {
                              const isCurrentQ = isSelected && exam.currentQuestionIdx === qIdx;
                              const qState = exam.unsavedAnswers[q.paper_question_id] || { answer_json: null, answer_text: null, visited: 0, mark_as_review: 0 };
                              const hasAns = exam.hasLiveAnswer(q.paper_question_id);
                              const isVisited = qState.visited === 1;
                              const isMarkAsReview = qState.mark_as_review === 1;

                              // Box style — matches InstructionsModal legend exactly
                              let boxStyle = {};
                              let statusText = "Not Visited";

                              if (isMarkAsReview && hasAns) {
                                // Answered + Marked for Review → solid blue
                                boxStyle = { background: '#3B82F6', border: 'none', color: '#FFFFFF' };
                                statusText = "Answered & Marked for Review";
                              } else if (isMarkAsReview) {
                                // Not answered, marked → light blue
                                boxStyle = { background: '#E3EDFF', border: 'none', color: '#3B82F6' };
                                statusText = "Marked for Review";
                              } else if (hasAns) {
                                // Answered → green
                                boxStyle = { background: '#00B050', border: 'none', color: '#FFFFFF' };
                                statusText = "Answered";
                              } else if (isVisited) {
                                // Visited, not answered → light red
                                boxStyle = { background: '#FFEBEB', border: 'none', color: '#FF2E37' };
                                statusText = "Not Answered";
                              } else {
                                // Not visited → light gray background, no border
                                boxStyle = { background: '#F1F5F9', border: 'none', color: '#334155' };
                              }

                              const currentStyle = isCurrentQ
                                ? {
                                  border: '2px solid #1E293B',
                                }
                                : {};

                              return (
                                <button
                                  key={q.paper_question_id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleGridClick(sectionId, qIdx, isSelected, isEnabled);
                                  }}
                                  style={{
                                    width: 24,
                                    height: 24,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 10,
                                    fontWeight: 700,
                                    borderRadius: '4px',
                                    position: 'relative',
                                    transition: 'all 0.15s ease',
                                    cursor: isEnabled ? 'pointer' : 'not-allowed',
                                    opacity: isEnabled ? 1 : 0.5,
                                    flexShrink: 0,
                                    boxSizing: 'border-box',
                                    outline: 'none',
                                    ...boxStyle,
                                    ...currentStyle,
                                  }}
                                  disabled={!isEnabled}
                                  title={`Question ${q.position} (${statusText})`}
                                >
                                  {String(q.position).padStart(2, '0')}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Left Column Footer - Submit Exam or Go to Home */}
            {isReadOnly ? (
              <div className="pt-4 border-t border-slate-100 mt-6">
                <Button
                  onClick={() => navigate('/home')}
                  variant="primary"
                  className="w-full h-9 rounded-lg font-semibold bg-[#F97316] text-white hover:bg-[#ea580c] border-none shadow-[0_10px_15px_-3px_rgba(249,115,22,0.1)] transition-all"
                >
                  Go To Home
                </Button>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100 mt-6">
                <Button
                  onClick={() => {
                    const hasMarkedForReview = exam.sections.some(sec =>
                      sec.questions?.some(q => exam.unsavedAnswers[q.paper_question_id]?.mark_as_review === 1)
                    );
                    if (hasMarkedForReview) {
                      setShowReviewConfirm(true);
                    } else {
                      exam.openSubmitModal();
                    }
                  }}
                  variant="primary"
                  className="w-full h-9 rounded-lg font-semibold bg-[#F97316] text-white hover:bg-[#ea580c] border-none shadow-[0_10px_15px_-3px_rgba(249,115,22,0.1)] transition-all"
                >
                  Finish & Submit Exam
                </Button>
              </div>
            )}
          </div>

          {/* Right Column: Question Panel or Paper instructions */}
          <div className={`flex-1 bg-white border border-slate-200/50 rounded-[24px] p-6 shadow-[0_4px_4px_rgba(0,0,0,0.1)] flex flex-col justify-between ${isFullHeight ? '' : 'overflow-y-auto'}`}>
            {activeSection ? (() => {
              const qIdx = exam.currentQuestionIdx;
              const q = activeSection.questions[qIdx];
              if (!q) {
                return (
                  <div className="flex flex-col items-center justify-center text-center space-y-4 my-auto py-10">
                    <Info className="h-8 w-8 text-slate-400" />
                    <p className="text-xs text-slate-500 font-semibold">
                      No questions found in this section.
                    </p>
                  </div>
                );
              }
              const qId = q.paper_question_id;
              const ansVal = exam.unsavedAnswers[qId] || { answer_json: null, answer_text: '' };
              const activeLangs = getQuestionWorkingLanguages();
              const defaultLang = activeLangs[0]?.value || '';
              const currentLangCode = ansVal.answer_json?.[0] || defaultLang;
              const currentLangObj = activeLangs.find(l => l.value === currentLangCode);
              const monacoLanguage = currentLangObj?.monaco_language_id || currentLangObj?.value || 'python';
              const isSectionCompleted = isSectionViewOnly
                || (activeSection.fixed_time === 1 && exam.completedSections.includes(activeSection.paper_section_id))
                || (activeSection.fixed_time === 1 && exam.sectionStatuses[activeSection.paper_section_id]?.is_blocked === 1);

              return (
                <div className="flex flex-col justify-between h-full space-y-6">
                  {/* Right Column Header */}
                  <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[9px] font-bold text-orange-500 uppercase tracking-widest block">
                        {activeSection.name}
                      </span>
                      <h2 className="text-base font-bold text-slate-900 leading-tight">
                        Question {q.position} of {activeSection.questions.length}
                      </h2>
                    </div>

                    {/* Timer Clocks */}
                    <div className="flex items-center gap-3">
                      {isSectionViewOnly && activeSection.fixed_time === 1 ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: '#ECFDF5',
                          border: '1px solid #047857',
                          borderRadius: '9999px',
                          padding: '4px 12px',
                          fontSize: '12px',
                          fontWeight: 700,
                          color: '#047857'
                        }}>
                          <Timer style={{ width: '14px', height: '14px', color: '#047857', flexShrink: 0 }} /> Time Spent: {formatTimeSpent(exam.sectionStatuses[activeSection.paper_section_id]?.time_consumed_seconds)}
                        </span>
                      ) : (isReadOnly || isSectionViewOnly) ? (
                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                          Review Mode
                        </span>
                      ) : (
                        <>

                          {/* Total Elapsed Time Card */}
                          <div style={{
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            paddingTop: '8px',
                            paddingRight: '12px',
                            paddingBottom: '8px',
                            paddingLeft: '12px',
                            width: '142px',
                            height: '48px',
                            background: '#FFF4ED',
                            border: '2px solid #F97316',
                            borderRadius: '12px',
                            borderWidth: '2px',
                            opacity: 1,
                            flex: 'none',
                            order: 1,
                            flexGrow: 0
                          }}>
                            <Timer className="flex-shrink-0" style={{ width: '24px', height: '24px', color: '#F97316' }} />
                            <span style={{
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 800,
                              fontSize: '20px',
                              lineHeight: '20px',
                              display: 'flex',
                              alignItems: 'center',
                              color: '#431407'
                            }}>
                              {exam.formatTimeLeft(exam.timeLeft)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right Column Body: Single Question */}
                  {q.type_code === 'CODING' ? (
                    <div className="flex-1 flex flex-col gap-6 min-h-0 overflow-y-auto pt-2 pb-8 animate-fadeIn">
                      {/* Top Section */}
                      <div className="flex-shrink-0 space-y-4">
                        {q.is_required === 1 && (
                          <div className="flex items-center justify-between border-b border-slate-200/40 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-rose-50 border border-rose-200/60 text-[9px] font-bold text-rose-600 rounded-full uppercase tracking-wider flex items-center gap-1">
                                <span className="h-1 w-1 bg-rose-500 rounded-full animate-pulse"></span>
                                Required
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Question Text */}
                        <div
                          className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed html-question-text"
                          dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(q.question_text) }}
                        />

                        {/* Question Instruction Text */}
                        {q.instruction_text && (
                          <div className="p-3 bg-slate-100/60 border border-slate-200/50 rounded-2xl text-xs text-slate-500 font-medium flex gap-2">
                            <Info className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-slate-700 block text-xs mb-0.5">Instruction</span>
                              <div className="text-xs text-slate-600">{q.instruction_text}</div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Split Columns */}
                      <div className="flex-1 flex flex-col lg:flex-row gap-6">
                        {/* Left Column: Sample Cases */}
                        <div className="flex-1 lg:w-1/2 flex flex-col gap-4 pb-4">
                          {q.sample_test_cases && q.sample_test_cases.length > 0 && (
                            <div className="space-y-3">
                              <span className="text-xs font-bold text-slate-600 block">Sample Cases</span>
                              <div className="overflow-x-auto border border-slate-200 rounded-2xl shadow-sm bg-white">
                                <table className="w-full text-left border-collapse text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-extrabold">
                                      <th className="p-3 text-xs font-bold text-slate-600">Case</th>
                                      <th className="p-3 text-xs font-bold text-slate-600">Inputs</th>
                                      <th className="p-3 text-xs font-bold text-slate-600">Expected Output</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {q.sample_test_cases.map((tc, tcIdx) => {
                                      const inputLines = (tc.input_data || "").split("\n");
                                      const config = getParsedConfig(q);
                                      const params = config.arguments || config.parameters || [];
                                      const returnType = config.return_type || "integer";
                                      return (
                                        <tr key={tcIdx} className="hover:bg-slate-50/50 transition-colors">
                                          <td className="p-3 font-bold text-slate-700 align-top whitespace-nowrap">
                                            {tcIdx + 1}
                                          </td>
                                          <td className="p-3 align-top">
                                            {params.length > 0 ? (
                                              <div className="space-y-1.5 font-mono">
                                                {params.map((param, pIdx) => {
                                                  const val = inputLines[pIdx] !== undefined ? inputLines[pIdx] : "";
                                                  return (
                                                    <div key={pIdx} className="text-xs flex items-center gap-1.5">
                                                      <span className="font-bold text-indigo-600">{param.name}</span>
                                                      <span className="text-slate-400">({param.type})</span>
                                                      <span className="text-slate-500">=</span>
                                                      <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-800 font-bold">{val}</span>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            ) : (
                                              <pre className="font-mono text-xs text-slate-700 bg-slate-55 border border-slate-200 rounded-lg p-2 whitespace-pre-wrap max-h-24 overflow-y-auto">
                                                {tc.input_data || <span className="italic text-slate-400">(empty)</span>}
                                              </pre>
                                            )}
                                          </td>
                                          <td className="p-3 align-top">
                                            <div className="font-mono text-xs flex items-center gap-1.5">
                                              <span className="text-slate-400">({returnType})</span>
                                              <span className="text-slate-500">=</span>
                                              <pre className="bg-emerald-50 border border-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold whitespace-pre-wrap max-h-20 overflow-y-auto inline-block">{formatOutputForDisplay(tc.expected_output)}</pre>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right Column: Code Editor & Compile Panel */}
                        <div className="flex-1 lg:w-1/2 flex flex-col gap-4 pb-4">
                          {/* Selector/Title Panel */}
                          <div className="flex items-center justify-between bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl flex-shrink-0">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                              <Code className="h-4 w-4 text-orange-500" />
                              Code Editor
                            </span>
                            <div className="flex items-center gap-2">
                              <div className="w-48 relative" ref={langDropdownRef}>
                                <button
                                  type="button"
                                  onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                                  disabled={isReadOnly || isSectionCompleted}
                                  className={`w-full flex items-center justify-between gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm transition-all duration-200 hover:bg-slate-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 ${
                                    (isReadOnly || isSectionCompleted) ? "opacity-60 cursor-not-allowed bg-slate-50" : "cursor-pointer"
                                  }`}
                                >
                                  <span className="truncate text-left flex-1 pr-1" title={currentLangObj?.label || "Select Language"}>
                                    {currentLangObj?.label || "Select Language"}
                                  </span>
                                  <ChevronDown className={`h-3 w-3 text-slate-400 flex-shrink-0 transition-transform duration-200 ${isLangDropdownOpen ? "transform rotate-180" : ""}`} />
                                </button>
                                
                                {isLangDropdownOpen && (
                                  <div className="absolute right-0 mt-1.5 w-full min-w-[176px] bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-[9999] animate-fadeIn">
                                    {activeLangs.map((opt) => {
                                      const isSelected = opt.value === currentLangCode;
                                      return (
                                        <button
                                          key={opt.value}
                                          type="button"
                                          onClick={() => {
                                            handleDropdownLanguageChange(qId, opt.value);
                                            setIsLangDropdownOpen(false);
                                          }}
                                          className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors flex items-center justify-between hover:bg-slate-50 ${
                                            isSelected 
                                              ? "text-orange-600 bg-orange-50/40 font-bold" 
                                              : "text-slate-600 hover:text-slate-800"
                                          }`}
                                        >
                                          <span className="truncate" title={opt.label}>{opt.label}</span>
                                          {isSelected && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0 ml-1.5" />
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                                {pendingLangChange && pendingLangChange.qId === qId && (
                                  <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5 z-[9999] animate-fadeIn text-xs text-slate-700 space-y-3">
                                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                      <AlertTriangle className="h-4 w-4 text-orange-500 flex-shrink-0" />
                                      <span>Discard your changes?</span>
                                    </div>
                                    <p className="text-slate-500 text-[11px] leading-relaxed">
                                      Switching language will replace your current code with the new language's starter template.
                                    </p>
                                    <div className="flex justify-end gap-2 pt-1.5 border-t border-slate-100">
                                      <button
                                        type="button"
                                        onClick={cancelLanguageChange}
                                        className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-bold rounded-lg transition-all"
                                      >
                                        Keep changes
                                      </button>
                                      <button
                                        type="button"
                                        onClick={confirmLanguageChange}
                                        className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow transition-all"
                                      >
                                        Discard changes
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {compilerError && (
                            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-semibold flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0" />
                              <span>{compilerError}</span>
                            </div>
                          )}

                          {/* Monaco Editor Container */}
                          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white flex-shrink-0">
                            <Editor
                              key={qId}
                              height="350px"
                              language={monacoLanguage}
                              value={getEditorValue()}
                              onChange={(value) => exam.handleTextChange(qId, value || '')}
                              theme={editorTheme === 'light' ? 'light' : 'vs-dark'}
                              beforeMount={(monaco) => {
                                monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
                                  noSemanticValidation: true,
                                  noSyntaxValidation: true,
                                });
                                monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
                                  noSemanticValidation: true,
                                  noSyntaxValidation: true,
                                });
                              }}
                              options={{
                                readOnly: isReadOnly || isSectionCompleted,
                                minimap: { enabled: false },
                                fontSize: 13,
                                fontFamily: 'Fira Code, Courier New, monospace',
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                wordWrap: 'on',
                                padding: { top: 8, bottom: 8 },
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

                          {/* Compile/Run Actions & Output */}
                          <div className="space-y-3 flex-shrink-0">
                            <div className="flex items-center justify-between">
                              <Button
                                onClick={runCode}
                                disabled={compiling || isReadOnly || isSectionCompleted || !getEditorValue() || !getEditorValue().trim()}
                                variant="primary"
                                size="sm"
                                className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-1.5 px-4 rounded-xl border-none shadow flex items-center gap-2 transition-all active:scale-95 animate-fadeIn"
                              >
                                {compiling ? (
                                  <>
                                    <svg className="animate-spin h-3.5 w-3.5 text-white shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                    </svg>
                                    Running...
                                  </>
                                ) : (
                                  <>
                                    <Code className="h-3.5 w-3.5" />
                                    Compile & Run
                                  </>
                                )}
                              </Button>
                            </div>

                            {(compiling || compilerResult) && (
                              <div className={`border rounded-2xl p-4 font-mono text-xs shadow-inner animate-fadeIn space-y-3 ${editorTheme === 'light'
                                ? "bg-slate-50 border-slate-200 text-slate-700"
                                : "bg-slate-900 border-slate-800 text-slate-300"
                                }`}>
                                <div className={`flex items-center justify-between border-b pb-2 mb-2 font-bold text-[10px] ${editorTheme === 'light'
                                  ? "border-slate-200 text-slate-500"
                                  : "border-slate-800 text-slate-500"
                                  }`}>
                                  <span>TEST RUN RESULTS</span>
                                  {compilerResult && Array.isArray(compilerResult) && compilerResult.length > 0 && (
                                    <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${compilerResult.every(r => r.passed)
                                      ? editorTheme === 'light'
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                        : "bg-emerald-950/40 text-emerald-400 border border-emerald-900"
                                      : editorTheme === 'light'
                                        ? "bg-rose-100 text-rose-800 border border-rose-200"
                                        : "bg-rose-955/40 text-rose-400 border border-rose-900"
                                      }`}>
                                      {compilerResult.every(r => r.passed) ? "Passed" : "Failed"}
                                    </span>
                                  )}
                                </div>

                                {compiling && (
                                  <div className={`animate-pulse ${editorTheme === 'light' ? "text-slate-500" : "text-slate-400"
                                    }`}>Executing code...</div>
                                )}

                                {compilerResult && Array.isArray(compilerResult) && (
                                  <>
                                    {/* List of Test Cases */}
                                    <div className={`flex flex-wrap gap-1.5 pb-2 border-b ${editorTheme === 'light' ? "border-slate-200" : "border-slate-800"
                                      }`}>
                                      {compilerResult.map((res, idx) => {
                                        const isSelected = selectedResultCaseIdx === idx;
                                        return (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setSelectedResultCaseIdx(idx)}
                                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${editorTheme === 'light'
                                              ? isSelected
                                                ? "bg-white text-slate-800 border-slate-300 shadow-sm"
                                                : "bg-slate-200/60 text-slate-550 border-transparent hover:bg-slate-200 hover:text-slate-700"
                                              : isSelected
                                                ? "bg-slate-800 text-white border-slate-700 shadow-sm"
                                                : "bg-slate-950 text-slate-400 border-transparent hover:bg-slate-900 hover:text-slate-300"
                                              }`}
                                          >
                                            <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${res.passed ? "bg-emerald-500 animate-pulse" : "bg-rose-500 animate-pulse"
                                              }`} />
                                            Case #{idx + 1}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {/* Selected Test Case Details */}
                                    {compilerResult[selectedResultCaseIdx] && (() => {
                                      const activeCase = compilerResult[selectedResultCaseIdx];
                                      const inputLines = (activeCase.stdin || "").split("\n");
                                      const config = getParsedConfig(q);
                                      const params = config.arguments || config.parameters || [];
                                      const returnType = config.return_type || "integer";
                                      return (
                                        <div className="space-y-3 mt-2">
                                          <div className={`flex items-center justify-between text-[10px] ${editorTheme === 'light' ? "text-slate-500" : "text-slate-500"
                                            }`}>
                                            <span>Status: <span className={activeCase.passed ? (editorTheme === 'light' ? "text-emerald-600 font-bold" : "text-emerald-400 font-bold") : (editorTheme === 'light' ? "text-rose-600 font-bold" : "text-rose-400 font-bold")}>{activeCase.status?.description || (activeCase.passed ? "Passed" : "Failed")}</span></span>
                                            <span>Case #{selectedResultCaseIdx + 1}</span>
                                          </div>
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px]">
                                            <div>
                                              <span className={`font-bold block uppercase ${editorTheme === 'light' ? "text-slate-500" : "text-slate-500"
                                                }`}>INPUT ARGUMENTS</span>
                                              <div className={`mt-1 p-2.5 rounded-xl border space-y-1 font-mono min-h-16 max-h-24 overflow-y-auto ${editorTheme === 'light'
                                                ? "bg-slate-100/50 border-slate-200 text-slate-700"
                                                : "bg-slate-950 border-slate-800 text-slate-300"
                                                }`}>
                                                {params.length > 0 ? (
                                                  params.map((param, pIdx) => {
                                                    const val = inputLines[pIdx] !== undefined ? inputLines[pIdx] : "";
                                                    return (
                                                      <div key={pIdx} className="text-[11px]">
                                                        <span className={`font-bold ${editorTheme === 'light' ? "text-indigo-600" : "text-indigo-400"
                                                          }`}>{param.name}</span>
                                                        <span className="text-slate-500"> ({param.type}): </span>
                                                        <span className={`font-semibold ${editorTheme === 'light' ? "text-slate-800" : "text-slate-200"
                                                          }`}>{val}</span>
                                                      </div>
                                                    );
                                                  })
                                                ) : (
                                                  <span className={editorTheme === 'light' ? "text-slate-400" : "text-slate-400"}>{activeCase.stdin || "(empty)"}</span>
                                                )}
                                              </div>
                                            </div>
                                            <div>
                                              <span className={`font-bold block uppercase ${editorTheme === 'light' ? "text-slate-500" : "text-slate-500"
                                                }`}>EXPECTED OUTPUT</span>
                                              <div className={`mt-1 p-2.5 rounded-xl border font-mono min-h-16 max-h-24 overflow-y-auto ${editorTheme === 'light'
                                                ? "bg-slate-100/50 border-slate-200 text-slate-700 font-bold"
                                                : "bg-slate-950 border-slate-800 text-slate-300"
                                                }`}>
                                                <span className="text-slate-500">({returnType}): </span>
                                                <pre className={`whitespace-pre-wrap inline ${activeCase.passed ? (editorTheme === 'light' ? "text-emerald-650" : "text-emerald-450 font-bold") : (editorTheme === 'light' ? "text-rose-655" : "text-emerald-450 font-bold")}`}>{formatOutputForDisplay(activeCase.expected_output) || "(empty)"}</pre>
                                              </div>
                                            </div>
                                          </div>

                                          <div className={`space-y-2 pt-2 border-t text-[10px] ${editorTheme === 'light' ? "border-slate-200" : "border-slate-800"
                                            }`}>
                                            {activeCase.compile_output && (
                                              <div>
                                                <span className="text-amber-500 font-bold block uppercase">Compile Output:</span>
                                                <pre className={`whitespace-pre-wrap mt-1 p-2 rounded-xl border max-h-24 overflow-y-auto font-mono ${editorTheme === 'light'
                                                  ? "text-amber-800 bg-amber-50/50 border-amber-200"
                                                  : "text-amber-300 bg-slate-950 border-slate-800"
                                                  }`}>{activeCase.compile_output}</pre>
                                              </div>
                                            )}
                                            {activeCase.stderr && (
                                              <div>
                                                <span className="text-rose-500 font-bold block uppercase">Runtime Error / Stderr:</span>
                                                <pre className={`whitespace-pre-wrap mt-1 p-2 rounded-xl border max-h-24 overflow-y-auto font-mono ${editorTheme === 'light'
                                                  ? "text-rose-700 bg-rose-50/50 border-rose-200"
                                                  : "text-rose-300 bg-slate-950 border-slate-800"
                                                  }`}>{activeCase.stderr}</pre>
                                              </div>
                                            )}
                                            <div>
                                              <span className="text-slate-400 font-bold block uppercase font-mono">Actual Output:</span>
                                              <pre className={`whitespace-pre-wrap mt-1 p-2 rounded-xl border max-h-24 overflow-y-auto font-mono ${editorTheme === 'light'
                                                ? "text-emerald-700 bg-emerald-50/50 border-emerald-200"
                                                : "text-emerald-400 bg-slate-950 border-slate-800"
                                                }`}>{activeCase.stdout || "(empty)"}</pre>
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
                        </div>
                      </div>
                    </div>
                  ) : q.type_code === 'SQL_QUERY' ? (
                    <div className="flex-1 flex flex-col gap-6 min-h-0 overflow-y-auto pt-2 pb-8 animate-fadeIn">
                      {/* Top Section */}
                      <div className="flex-shrink-0 space-y-4">
                        {q.is_required === 1 && (
                          <div className="flex items-center justify-between border-b border-slate-200/40 pb-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-rose-50 border border-rose-200/60 text-[9px] font-bold text-rose-600 rounded-full uppercase tracking-wider flex items-center gap-1">
                                <span className="h-1 w-1 bg-rose-500 rounded-full animate-pulse"></span>
                                Required
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Question Text */}
                        <div
                          className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed html-question-text"
                          dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(q.question_text) }}
                        />

                        {/* Question Instruction Text */}
                        {q.instruction_text && (
                          <div className="p-3 bg-slate-100/60 border border-slate-200/50 rounded-2xl text-xs text-slate-500 font-medium flex gap-2">
                            <Info className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-slate-700 block text-xs mb-0.5">Instruction</span>
                              <div className="text-xs text-slate-600">{q.instruction_text}</div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Split Columns */}
                      <div className="flex-1 flex flex-col lg:flex-row gap-6">
                        {/* Left Column: Sample Cases */}
                        <div className="flex-1 lg:w-1/2 flex flex-col gap-4 pb-4">

                          {/* Sample Cases */}
                          {q.sample_test_cases && q.sample_test_cases.length > 0 && (
                            <div className="space-y-3">
                              <span className="text-xs font-bold text-slate-600 block">Sample Cases</span>
                              <div className="space-y-4">
                                {q.sample_test_cases.map((tc, tcIdx) => {
                                  const config = getParsedConfig(q);
                                  return (
                                    <div key={tcIdx} className="border border-slate-200 rounded-2xl p-4 shadow-sm bg-white space-y-3">
                                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                        <span className="text-xs font-bold text-slate-700">Case {tcIdx + 1}</span>
                                      </div>

                                      {/* Seed SQL (Inserted Data) */}
                                      {(renderInsertTables(config.schema_sql, tc.input_data) || tc.input_data) && (
                                        <div className="space-y-1">
                                          <span className="text-xs font-bold text-slate-600 block">Data</span>
                                          {renderInsertTables(config.schema_sql, tc.input_data) || (
                                            <pre className="font-mono text-xs text-slate-755 bg-slate-50 border border-slate-200 rounded-lg p-2 whitespace-pre-wrap max-h-32 overflow-y-auto">
                                              {tc.input_data}
                                            </pre>
                                          )}
                                        </div>
                                      )}

                                      {/* Expected Output */}
                                      <div className="space-y-1">
                                        <span className="text-xs font-bold text-slate-600 block">Expected Output</span>
                                        {tc.expected_output ? (
                                          formatSqlOutputToTable(tc.expected_output)
                                        ) : (
                                          <div className="text-xs text-slate-450 italic">No output expected.</div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right Column: SQL workspace, Theme Toggle, Run Button */}
                        <div className="flex-1 lg:w-1/2 flex flex-col gap-4 pb-4">
                          {/* Title / Theme Selector Header */}
                          <div className="flex items-center justify-between bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl flex-shrink-0">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                              <Database className="h-4 w-4 text-orange-500" />
                              SQL (SQLite 3.27.2)
                            </span>
                          </div>

                          {/* Monaco SQL Editor */}
                          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white flex-shrink-0">
                            <Editor
                              key={qId}
                              height="350px"
                              language="sql"
                              value={getEditorValue()}
                              onChange={(value) => exam.handleTextChange(qId, value || '')}
                              theme={editorTheme === 'light' ? 'light' : 'vs-dark'}
                              options={{
                                readOnly: isReadOnly || isSectionCompleted,
                                minimap: { enabled: false },
                                fontSize: 13,
                                fontFamily: 'Fira Code, Courier New, monospace',
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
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

                          {/* Action Button & Compilation Results */}
                          <div className="space-y-3 flex-shrink-0">
                            <div className="flex items-center justify-between">
                              <Button
                                onClick={runCode}
                                disabled={compiling || isReadOnly || isSectionCompleted || !getEditorValue() || !getEditorValue().trim()}
                                variant="primary"
                                size="sm"
                                className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-1.5 px-4 rounded-xl border-none shadow flex items-center gap-2 transition-all active:scale-95 animate-fadeIn"
                              >
                                {compiling ? (
                                  <>
                                    <svg className="animate-spin h-3.5 w-3.5 text-white shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                    </svg>
                                    Running...
                                  </>
                                ) : (
                                  <>
                                    <Code className="h-3.5 w-3.5" />
                                    Run Query
                                  </>
                                )}
                              </Button>
                            </div>

                            {(compiling || compilerResult) && (
                              <div className={`border rounded-2xl p-4 font-mono text-xs shadow-inner animate-fadeIn space-y-3 ${editorTheme === 'light'
                                ? "bg-slate-50 border-slate-200 text-slate-700"
                                : "bg-slate-900 border-slate-800 text-slate-300"
                                }`}>
                                <div className={`flex items-center justify-between border-b pb-2 mb-2 font-bold text-[10px] ${editorTheme === 'light'
                                  ? "border-slate-200 text-slate-550"
                                  : "border-slate-800 text-slate-500"
                                  }`}>
                                  <span>QUERY EXECUTION RESULTS</span>
                                  {compilerResult && Array.isArray(compilerResult) && compilerResult.length > 0 && (
                                    <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${compilerResult.every(r => r.passed)
                                      ? editorTheme === 'light'
                                        ? "bg-emerald-100 text-emerald-805 border border-emerald-200"
                                        : "bg-emerald-950/40 text-emerald-400 border border-emerald-900"
                                      : editorTheme === 'light'
                                        ? "bg-rose-100 text-rose-805 border border-rose-200"
                                        : "bg-rose-950/40 text-rose-400 border border-rose-900"
                                      }`}>
                                      {compilerResult.every(r => r.passed) ? "Passed" : "Failed"}
                                    </span>
                                  )}
                                </div>

                                {compiling && (
                                  <div className={`animate-pulse ${editorTheme === 'light' ? "text-slate-500" : "text-slate-400"
                                    }`}>Running query...</div>
                                )}

                                {compilerResult && Array.isArray(compilerResult) && (
                                  <>
                                    {/* List of Test Cases */}
                                    <div className={`flex flex-wrap gap-1.5 pb-2 border-b ${editorTheme === 'light' ? "border-slate-200" : "border-slate-800"
                                      }`}>
                                      {compilerResult.map((res, idx) => {
                                        const isSelected = selectedResultCaseIdx === idx;
                                        return (
                                          <button
                                            key={idx}
                                            type="button"
                                            onClick={() => setSelectedResultCaseIdx(idx)}
                                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border ${editorTheme === 'light'
                                              ? isSelected
                                                ? "bg-white text-slate-800 border-slate-300 shadow-sm"
                                                : "bg-slate-200/60 text-slate-550 border-transparent hover:bg-slate-200 hover:text-slate-700"
                                              : isSelected
                                                ? "bg-slate-800 text-white border-slate-700 shadow-sm"
                                                : "bg-slate-955 text-slate-400 border-transparent hover:bg-slate-900 hover:text-slate-300"
                                              }`}
                                          >
                                            <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${res.passed ? "bg-emerald-500 animate-pulse" : "bg-rose-500 animate-pulse"
                                              }`} />
                                            Case #{idx + 1}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {/* Selected Test Case Details */}
                                    {compilerResult[selectedResultCaseIdx] && (() => {
                                      const activeCase = compilerResult[selectedResultCaseIdx];
                                      return (
                                        <div className="space-y-3 mt-2">
                                          <div className={`flex items-center justify-between text-[10px] ${editorTheme === 'light' ? "text-slate-500" : "text-slate-500"
                                            }`}>
                                            <span>Status: <span className={activeCase.passed ? (editorTheme === 'light' ? "text-emerald-600 font-bold" : "text-emerald-400 font-bold") : (editorTheme === 'light' ? "text-rose-600 font-bold" : "text-rose-400 font-bold")}>{activeCase.status?.description || (activeCase.passed ? "Passed" : "Failed")}</span></span>
                                            <span>Case #{selectedResultCaseIdx + 1}</span>
                                          </div>

                                          {activeCase.stderr && (
                                            <div>
                                              <span className="text-rose-505 font-bold block uppercase text-[10px]">Error:</span>
                                              <pre className={`whitespace-pre-wrap mt-1 p-2 rounded-xl border max-h-24 overflow-y-auto font-mono ${editorTheme === 'light'
                                                ? "text-rose-700 bg-rose-50/50 border-rose-200"
                                                : "text-rose-300 bg-slate-950 border-slate-800"
                                                }`}>{activeCase.stderr}</pre>
                                            </div>
                                          )}

                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px]">
                                            <div>
                                              <span className={`font-bold block uppercase ${editorTheme === 'light' ? "text-slate-505" : "text-slate-500"
                                                }`}>EXPECTED OUTPUT</span>
                                              <div className="mt-1">
                                                {activeCase.expected_output ? (
                                                  formatSqlOutputToTable(activeCase.expected_output)
                                                ) : (
                                                  <div className="text-xs text-slate-405 italic">No output expected.</div>
                                                )}
                                              </div>
                                            </div>
                                            <div>
                                              <span className={`font-bold block uppercase ${editorTheme === 'light' ? "text-slate-550" : "text-slate-500"
                                                }`}>ACTUAL OUTPUT</span>
                                              <div className="mt-1">
                                                {activeCase.stdout ? (
                                                  formatSqlOutputToTable(activeCase.stdout)
                                                ) : (
                                                  <div className="text-xs text-slate-400 italic">No output.</div>
                                                )}
                                              </div>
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
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={`flex-1 space-y-4 pr-1 pb-8 ${isMcq ? '' : 'overflow-y-auto'}`}>
                      {q.is_required === 1 && (
                        <div className="flex items-center justify-between border-b border-slate-200/40 pb-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-rose-50 border border-rose-200/60 text-[9px] font-bold text-rose-600 rounded-full uppercase tracking-wider flex items-center gap-1">
                              <span className="h-1 w-1 bg-rose-500 rounded-full animate-pulse"></span>
                              Required
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Question Text */}
                      <div
                        className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed html-question-text"
                        dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(q.question_text) }}
                      />

                      {/* Instruction Callout */}
                      {q.instruction_text && (
                        <div className="p-3 bg-slate-100/60 border border-slate-200/50 rounded-2xl text-xs text-slate-500 font-medium flex gap-2">
                          <Info className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-700 block uppercase tracking-wider text-[8px]">Instruction</span>
                            {q.instruction_text}
                          </div>
                        </div>
                      )}

                      {/* Input Fields */}
                      <div className="pt-2">
                        {q.input_component === 'radio' && (
                          <div className="space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = Array.isArray(ansVal.answer_json) && ansVal.answer_json.includes(opt.option_id);
                              let labelClass = 'bg-white border-slate-200/80 text-slate-600 hover:border-slate-300 hover:bg-slate-50';
                              let bubbleClass = 'bg-slate-100 border-slate-300 text-slate-500';

                              if (isSelected) {
                                labelClass = 'bg-orange-500/5 border-orange-500 text-orange-950 ring-1 ring-orange-500/25';
                                bubbleClass = 'bg-orange-500 border-orange-500 text-white';
                              } else if (isReadOnly) {
                                labelClass = 'bg-white border-slate-200/60 text-slate-400';
                                bubbleClass = 'bg-slate-50 border-slate-250 text-slate-400';
                              }

                              return (
                                <label
                                  key={opt.option_id}
                                  onClick={() => !isReadOnly && !isSectionCompleted && exam.handleMcqSingleSelect(qId, opt.option_id)}
                                  className={`flex items-start gap-4 p-3 rounded-2xl border text-xs sm:text-sm font-semibold cursor-pointer transition-all ${labelClass} ${(isReadOnly || isSectionCompleted) ? 'pointer-events-none opacity-90' : ''}`}
                                >
                                  <div className={`flex items-center justify-center h-5 w-5 rounded-full border text-xs font-bold flex-shrink-0 transition-all ${bubbleClass}`}>
                                    {String.fromCharCode(65 + optIdx)}
                                  </div>
                                  <div className="space-y-1 flex-grow prose max-w-none text-xs sm:text-sm">
                                    <div dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(opt.option_text) }} />
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {q.input_component === 'checkbox' && (
                          <div className="space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = Array.isArray(ansVal.answer_json) && ansVal.answer_json.includes(opt.option_id);
                              let labelClass = 'bg-white border-slate-200/80 text-slate-600 hover:border-slate-300 hover:bg-slate-50';
                              let bubbleClass = 'bg-slate-100 border-slate-300 text-slate-500';

                              if (isSelected) {
                                labelClass = 'bg-orange-500/5 border-orange-500 text-orange-950 ring-1 ring-orange-500/25';
                                bubbleClass = 'bg-orange-500 border-orange-500 text-white';
                              } else if (isReadOnly) {
                                labelClass = 'bg-white border-slate-200/60 text-slate-400';
                                bubbleClass = 'bg-slate-50 border-slate-250 text-slate-400';
                              }

                              return (
                                <label
                                  key={opt.option_id}
                                  onClick={() => !isReadOnly && !isSectionCompleted && exam.handleMcqMultiSelect(qId, opt.option_id)}
                                  className={`flex items-start gap-4 p-3 rounded-2xl border text-xs sm:text-sm font-semibold cursor-pointer transition-all ${labelClass} ${(isReadOnly || isSectionCompleted) ? 'pointer-events-none opacity-90' : ''}`}
                                >
                                  <div className={`flex items-center justify-center h-5 w-5 rounded-lg border text-xs font-bold flex-shrink-0 transition-all ${bubbleClass}`}>
                                    {String.fromCharCode(65 + optIdx)}
                                  </div>
                                  <div className="space-y-1 flex-grow prose max-w-none text-xs sm:text-sm">
                                    <div dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(opt.option_text) }} />
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {q.input_component === 'textarea' && (
                          <TextareaInput
                            rows={5}
                            value={ansVal.answer_text}
                            onChange={(e) => exam.handleTextChange(qId, e.target.value)}
                            placeholder="Provide your descriptive response here..."
                            disabled={isReadOnly || isSectionCompleted}
                          />
                        )}

                        {q.input_component === 'editor' && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600">
                              <Database className="h-3.5 w-3.5 text-orange-500" />
                              SQL Workspace
                            </div>
                            <TextareaInput
                              rows={5}
                              value={ansVal.answer_text}
                              onChange={(e) => exam.handleTextChange(qId, e.target.value)}
                              placeholder="SELECT * FROM table..."
                              className="!font-mono !bg-slate-950 !text-emerald-400 !border-slate-900"
                              disabled={isReadOnly || isSectionCompleted}
                            />
                          </div>
                        )}

                        {q.input_component === 'dragdrop' && (
                          <div className="space-y-2">
                            {exam.getSortedOrderingOptions(q).map((opt, oIdx) => (
                              <div
                                key={opt.option_id}
                                draggable={!isReadOnly && !isSectionCompleted}
                                onDragStart={(e) => {
                                  if (isReadOnly || isSectionCompleted) return;
                                  e.dataTransfer.setData("text/plain", String(oIdx));
                                  e.dataTransfer.effectAllowed = "move";
                                }}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  if (isReadOnly || isSectionCompleted) return;
                                  const sourceIdx = parseInt(e.dataTransfer.getData("text/plain"));
                                  if (sourceIdx !== undefined && sourceIdx !== null && sourceIdx !== oIdx) {
                                    exam.handleOrderingReorder(qId, q.options, sourceIdx, oIdx);
                                  }
                                }}
                                className={`flex items-center justify-between p-3 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm font-semibold hover:border-slate-300 transition-all shadow-sm select-none ${(isReadOnly || isSectionCompleted) ? 'pointer-events-none opacity-90' : 'cursor-grab'}`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="flex items-center justify-center h-5 w-5 rounded-full border text-xs font-bold bg-slate-100 border-slate-300 text-slate-500">
                                    {opt.option_key || String.fromCharCode(65 + q.options.findIndex(o => o.option_id === opt.option_id))}
                                  </div>
                                  <div className="text-slate-750 prose max-w-none text-xs sm:text-sm">
                                    <div dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(opt.option_text) }} />
                                  </div>
                                </div>
                                <Hand className="h-4 w-4 text-slate-400" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Explanation (Review Mode) */}
                      {isReadOnly && q.answer_explanation && (
                        <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl text-xs sm:text-sm text-slate-700 leading-relaxed mt-4">
                          <span className="font-bold text-blue-900 block uppercase tracking-wider text-[9px] mb-1">Answer Explanation</span>
                          <div dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(q.answer_explanation) }} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Right Column Footer: Question Nav Buttons */}
                  <div className="flex justify-between items-center pt-4 border-t border-slate-100 flex-shrink-0">
                    <div className="flex gap-2 items-center">
                      <Button
                        onClick={handleBack}
                        variant="ghost"
                        className="font-bold text-slate-500 border border-slate-200 text-xs py-2 px-4 rounded-xl"
                        disabled={qIdx === 0}
                      >
                        Back
                      </Button>
                    </div>

                    <div className="flex gap-2 items-center">
                      {/* Clear Answer — placed before Skip */}
                      {!isReadOnly && !isSectionCompleted && exam.isQuestionSaved(qId) && (
                        <button
                          onClick={() => exam.handleClearQuestion(qId)}
                          className="text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-rose-600 px-2 py-0.5 rounded transition-all"
                        >
                          Clear Answer
                        </button>
                      )}



                      {/* Mark as Review / Marked as Review */}
                      {(!isReadOnly && !isSectionCompleted) ? (
                        <button
                          type="button"
                          onClick={() => exam.toggleMarkAsReview(qId)}
                          style={exam.unsavedAnswers[qId]?.mark_as_review === 1
                            ? {
                              width: '145px',
                              height: '34px',
                              borderRadius: '12px',
                              gap: '4px',
                              opacity: 1,
                              paddingTop: '8px',
                              paddingRight: '16px',
                              paddingBottom: '8px',
                              paddingLeft: '16px',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              background: '#3B82F6',
                              borderColor: '#3B82F6',
                              color: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 600,
                              fontSize: '11px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }
                            : {
                              width: '145px',
                              height: '34px',
                              borderRadius: '12px',
                              gap: '4px',
                              opacity: 1,
                              paddingTop: '8px',
                              paddingRight: '16px',
                              paddingBottom: '8px',
                              paddingLeft: '16px',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              background: '#FFFFFF',
                              borderColor: '#3B82F6',
                              color: '#3B82F6',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 600,
                              fontSize: '11px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }
                          }
                        >
                          {exam.unsavedAnswers[qId]?.mark_as_review === 1 ? (
                            <>
                              <span style={{ fontSize: '12px' }}>★</span>
                              <span>Marked as Review</span>
                            </>
                          ) : (
                            <>
                              <span style={{ fontSize: '12px' }}>☆</span>
                              <span>Mark as Review</span>
                            </>
                          )}
                        </button>
                      ) : (
                        exam.unsavedAnswers[qId]?.mark_as_review === 1 && (
                          <button
                            type="button"
                            disabled
                            style={{
                              width: '145px',
                              height: '34px',
                              borderRadius: '12px',
                              gap: '4px',
                              opacity: 0.8,
                              paddingTop: '8px',
                              paddingRight: '16px',
                              paddingBottom: '8px',
                              paddingLeft: '16px',
                              borderWidth: '1px',
                              borderStyle: 'solid',
                              background: '#3B82F6',
                              borderColor: '#3B82F6',
                              color: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontFamily: "'Inter', sans-serif",
                              fontWeight: 600,
                              fontSize: '11px',
                              cursor: 'not-allowed',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          >
                            <span style={{ fontSize: '12px' }}>★</span>
                            <span>Marked as Review</span>
                          </button>
                        )
                      )}

                      {(isReadOnly || isSectionCompleted) ? (
                        <Button
                          onClick={async () => {
                            if (qIdx < activeSection.questions.length - 1) {
                              exam.setCurrentQuestionIdx(prev => prev + 1);
                            } else {
                              const currentSectionIdx = exam.sections.findIndex(s => s.paper_section_id === exam.activeSectionId);
                              const nextSection = exam.sections[currentSectionIdx + 1];
                              if (nextSection) {
                                await exam.startSection(nextSection.paper_section_id, 0, true);
                              } else {
                                setToast({
                                  message: "You have reached the last question of the exam paper.",
                                  type: "warning"
                                });
                              }
                            }
                          }}
                          variant="primary"
                          className="font-bold shadow-md shadow-orange-500/10 text-xs py-2 px-4 rounded-xl bg-orange-500 text-white flex items-center gap-1.5"
                        >
                          Next
                        </Button>
                      ) : (
                        <Button
                          onClick={async () => {
                            const hasAnswer = exam.hasLiveAnswer(qId);
                            if (hasAnswer) {
                              // Has answer — save it
                              await exam.saveQuestionAnswer(qId, ansVal.answer_json, ansVal.answer_text);
                            } else {
                              // No answer — mark as visited/skipped (just advance)
                              exam.markQuestionVisited && exam.markQuestionVisited(qId);
                            }
                            // Advance to next question or section
                            if (qIdx < activeSection.questions.length - 1) {
                              exam.setCurrentQuestionIdx(prev => prev + 1);
                            } else {
                              const currentSectionIdx = exam.sections.findIndex(s => s.paper_section_id === exam.activeSectionId);
                              const nextSection = exam.sections[currentSectionIdx + 1];
                              if (nextSection) {
                                await exam.startSection(nextSection.paper_section_id, 0, true);
                              } else {
                                setToast({
                                  message: "You have reached the last question of the exam paper. Please submit your exam paper.",
                                  type: "warning"
                                });
                              }
                            }
                          }}
                          variant="primary"
                          className="font-bold shadow-md shadow-orange-500/10 text-xs py-2 px-4 rounded-xl bg-orange-500 text-white flex items-center gap-1.5"
                        >
                          {exam.saving && (
                            <svg className="animate-spin h-3.5 w-3.5 text-white shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                            </svg>
                          )}
                          {qIdx === activeSection.questions.length - 1 && !exam.sections[exam.sections.findIndex(s => s.paper_section_id === exam.activeSectionId) + 1] ? 'Save' : 'Next'}
                        </Button>
                      )}

                      {!isReadOnly && !isSectionCompleted && activeSection.fixed_time === 1 && (
                        <Button
                          onClick={exam.openSectionModal}
                          variant="primary"
                          className="font-bold shadow-md shadow-orange-500/10 text-xs py-2 px-4 rounded-xl bg-emerald-600 text-white border-none"
                        >
                          Submit Section
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })() : (
              /* Onboarding / No active section instructions pane */
              <div className="flex-1 flex flex-col justify-between h-full">
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">General Exam Instructions</h2>
                    <p className="text-sm text-slate-500 mt-1">Please read instructions carefully before starting.</p>
                  </div>

                  {exam.paper.assessment_paper.instructions ? (
                    <div className="p-5 bg-orange-50/40 border border-orange-100 rounded-3xl text-sm text-slate-600 leading-relaxed shadow-sm max-h-[350px] overflow-y-auto">
                      <div dangerouslySetInnerHTML={{ __html: exam.formatHtmlContent(exam.paper.assessment_paper.instructions) }} />
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">No instructions registered for this paper.</p>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center text-center py-6 mt-6 border-t border-slate-100">
                  <div className="w-12 h-12 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center text-orange-500 mb-3">
                    <Info className="h-6 w-6" />
                  </div>
                  <p className="text-sm text-slate-600 font-bold">
                    Select a section from the left side panel to start or resume your assessment questions.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Review Marked Questions Confirmation Modal */}
      <ConfirmModal
        show={showReviewConfirm}
        title="Questions Marked for Review"
        message="You still have questions marked for review. Would you like to review them before submitting the exam?"
        onConfirm={() => {
          setShowReviewConfirm(false);
          exam.openSubmitModal();
        }}
        onCancel={() => setShowReviewConfirm(false)}
        confirmLabel="No, Submit Paper"
        cancelLabel="Yes, Review"
        confirmVariant="primary"
      />

      {/* Confirmation Modal Overlay */}
      <ConfirmModal
        show={exam.showSubmitModal}
        title="Submit Exam Paper?"
        message="Are you sure you want to finish and submit your test attempt? You will not be able to modify your answers after this action."
        onConfirm={() => exam.handleFinalSubmit((err) => setToast({ message: err || 'Failed to submit exam.', type: 'error' }))}
        onCancel={exam.closeSubmitModal}
        confirmLabel="Yes, Submit Exam"
        cancelLabel="No, Keep Writing"
        confirmVariant="primary"
      />

      <ConfirmModal
        show={exam.showSectionModal}
        title="Submit Section?"
        message="Are you sure you want to complete this section? You will not be able to update answers for it."
        onConfirm={() => exam.confirmSubmitSection((msg) => setToast({ message: msg, type: 'success' }))}
        onCancel={exam.closeSectionModal}
        confirmLabel="Yes, Submit Section"
        cancelLabel="No, Keep Writing"
        confirmVariant="primary"
      />

      <ConfirmModal
        show={showSkipConfirm}
        title="Discard Unsaved Changes?"
        message="You have selected or added an answer but not saved it. If you skip or navigate away, your changes will be cleared. Are you sure you want to proceed?"
        onConfirm={executePendingNav}
        onCancel={() => {
          setShowSkipConfirm(false);
          setPendingNav(null);
        }}
        confirmLabel="Yes, Skip & Discard"
        cancelLabel="No, Keep Answer"
        confirmVariant="primary"
        widthClass="max-w-md"
      />

      <InstructionsModal
        show={showPopupInstructions}
        onClose={() => setShowPopupInstructions(false)}
        instructions={exam.paper?.assessment_paper?.instructions}
      />

      {/* Toast Notification */}
      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Loading Overlay Indicators */}
      {exam.loading && <OverlayLoader message="Processing request..." />}

      {/* Webcam & Face Detection Proctoring Widget */}
      {isExamActive && (hasCameraRule || (config?.enabled_services || []).includes('PHOTO_CAPTURE')) && (
        <WebcamProctor
          onViolation={handleViolation}
          isActive={isExamActive}
          rules={config.rules}
          enabledServices={config?.enabled_services}
          candidatePaperId={candidatePaperId}
          photoCaptureDuration={config?.photo_capture_duration}
        />
      )}

      {/* ── DEV-ONLY Violation Debug Panel ─────────────────────────────── */}
      {import.meta.env.DEV && (
        <div
          style={{
            position: 'fixed',
            bottom: devPanelPos.bottom,
            right: devPanelPos.right,
            width: 360,
            maxHeight: 420,
            zIndex: 99999,
            background: 'rgba(15, 23, 42, 0.96)',
            border: '1px solid #334155',
            borderRadius: 14,
            padding: '12px',
            fontFamily: 'monospace',
            fontSize: 11,
            color: '#94a3b8',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            backdropFilter: 'blur(6px)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
            userSelect: 'none'
          }}
        >
          {/* Header — drag handle */}
          <div
            onMouseDown={handleDevDragStart}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'grab', paddingBottom: 2 }}
          >
            <span style={{ color: '#f97316', fontWeight: 'bold', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
              🛡️ Violation Monitor (DEV)
            </span>
            <span style={{ color: '#475569', fontSize: 9 }}>⠿ drag</span>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #334155', paddingBottom: 4, gap: 8 }}>
            <button
              onClick={() => setDevTab('rules')}
              style={{
                background: 'none',
                border: 'none',
                color: devTab === 'rules' ? '#f97316' : '#64748b',
                fontWeight: devTab === 'rules' ? 'bold' : 'normal',
                cursor: 'pointer',
                fontSize: 10,
                padding: '2px 4px',
                outline: 'none'
              }}
            >
              Rules & Counts
            </button>
            <button
              onClick={() => setDevTab('logs')}
              style={{
                background: 'none',
                border: 'none',
                color: devTab === 'logs' ? '#f97316' : '#64748b',
                fontWeight: devTab === 'logs' ? 'bold' : 'normal',
                cursor: 'pointer',
                fontSize: 10,
                padding: '2px 4px',
                outline: 'none'
              }}
            >
              Live Logs ({devLog.length})
            </button>
          </div>

          {/* Tab Content */}
          {devTab === 'rules' ? (
            <div style={{ overflowY: 'auto', flex: 1, maxHeight: 320, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {!config || !config.rules || Object.keys(config.rules).length === 0 ? (
                <div style={{ color: '#475569', textAlign: 'center', padding: '12px 0', fontSize: 10 }}>
                  Loading violation configurations...
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1e293b', color: '#cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '4px 2px' }}>Violation Code</th>
                      <th style={{ padding: '4px 2px', textAlign: 'center' }}>Count</th>
                      <th style={{ padding: '4px 2px', textAlign: 'center', color: '#f59e0b' }}>Warn</th>
                      <th style={{ padding: '4px 2px', textAlign: 'center', color: '#f97316' }}>Lock</th>
                      <th style={{ padding: '4px 2px', textAlign: 'center', color: '#ef4444' }}>Auto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(config.rules).map(([code, rule]) => {
                      const count = config.counts?.[code] || 0;
                      const hasViolation = count > 0;
                      return (
                        <tr
                          key={code}
                          style={{
                            borderBottom: '1px solid #1e293b',
                            background: hasViolation ? 'rgba(249, 115, 22, 0.05)' : 'transparent'
                          }}
                        >
                          <td style={{ padding: '6px 2px', color: hasViolation ? '#e2e8f0' : '#94a3b8', fontWeight: hasViolation ? 'bold' : 'normal' }}>
                            {code}
                          </td>
                          <td style={{ padding: '6px 2px', textAlign: 'center', color: hasViolation ? '#f97316' : '#475569', fontWeight: hasViolation ? 'bold' : 'normal' }}>
                            {count}
                          </td>
                          <td style={{ padding: '6px 2px', textAlign: 'center', color: '#64748b' }}>
                            {rule.warning_threshold ?? '-'}
                          </td>
                          <td style={{ padding: '6px 2px', textAlign: 'center', color: '#64748b' }}>
                            {rule.lock_threshold ?? '-'}
                          </td>
                          <td style={{ padding: '6px 2px', textAlign: 'center', color: '#64748b' }}>
                            {rule.auto_submit_threshold ?? '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          ) : (
            // Live Logs View
            devLog.length === 0 ? (
              <div style={{ color: '#475569', textAlign: 'center', padding: '12px 0', fontSize: 10 }}>
                No violations detected yet.<br />Try switching tabs, right-clicking, or pressing PrintScreen.
              </div>
            ) : (
              <div style={{ overflowY: 'auto', maxHeight: 320, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {devLog.map((entry, i) => {
                  const actionColor =
                    entry.action === 'AUTO_SUBMIT' ? '#ef4444'
                      : entry.action === 'LOCK' ? '#f97316'
                        : entry.action === 'WARNING' ? '#f59e0b'
                          : '#22c55e';
                  return (
                    <div
                      key={i}
                      style={{
                        background: 'rgba(30, 41, 59, 0.8)',
                        border: `1px solid ${actionColor}40`,
                        borderLeft: `3px solid ${actionColor}`,
                        borderRadius: 8,
                        padding: '5px 8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#e2e8f0', fontWeight: 'bold', fontSize: 11 }}>
                          {entry.code}
                        </span>
                        <span style={{ color: actionColor, fontSize: 9, fontWeight: 'bold', textTransform: 'uppercase' }}>
                          {entry.action}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: 9 }}>
                        <span>Count: <strong style={{ color: '#cbd5e1' }}>#{entry.count}</strong> &nbsp; Saved to DB ✓</span>
                        <span>{entry.ts}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      )}

      <Footer />
    </div>
  );
}
