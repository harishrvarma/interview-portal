export const NATIVE_TYPES = {
  python: {
    integer: "int",
    string: "str",
    float: "float",
    boolean: "bool",
    integer_array: "List[int]",
    string_array: "List[str]",
    float_array: "List[float]",
    "2d_integer_array": "List[List[int]]",
    "2d_string_array": "List[List[str]]",
    "2d_float_array": "List[List[float]]"
  },
  javascript: {
    integer: "number",
    string: "string",
    float: "number",
    boolean: "boolean",
    integer_array: "number[]",
    string_array: "string[]",
    float_array: "number[]",
    "2d_integer_array": "number[][]",
    "2d_string_array": "string[][]",
    "2d_float_array": "number[][]"
  },
  typescript: {
    integer: "number",
    string: "string",
    float: "number",
    boolean: "boolean",
    integer_array: "number[]",
    string_array: "string[]",
    float_array: "number[]",
    "2d_integer_array": "number[][]",
    "2d_string_array": "string[][]",
    "2d_float_array": "number[][]"
  },
  java: {
    integer: "int",
    string: "String",
    float: "double",
    boolean: "boolean",
    integer_array: "int[]",
    string_array: "String[]",
    float_array: "double[]",
    "2d_integer_array": "int[][]",
    "2d_string_array": "String[][]",
    "2d_float_array": "double[][]"
  },
  cpp: {
    integer: "int",
    string: "string",
    float: "double",
    boolean: "bool",
    integer_array: "vector<int>",
    string_array: "vector<string>",
    float_array: "vector<double>",
    "2d_integer_array": "vector<vector<int>>",
    "2d_string_array": "vector<vector<string>>",
    "2d_float_array": "vector<vector<double>>"
  },
  c: {
    integer: "int",
    string: "char*",
    float: "double",
    boolean: "int",
    integer_array: "int*",
    string_array: "char**",
    float_array: "double*",
    "2d_integer_array": "int**",
    "2d_string_array": "char***",
    "2d_float_array": "double**"
  },
  csharp: {
    integer: "int",
    string: "string",
    float: "double",
    boolean: "bool",
    integer_array: "int[]",
    string_array: "string[]",
    float_array: "double[]",
    "2d_integer_array": "int[][]",
    "2d_string_array": "string[][]",
    "2d_float_array": "double[][]"
  },
  go: {
    integer: "int",
    string: "string",
    float: "float64",
    boolean: "bool",
    integer_array: "[]int",
    string_array: "[]string",
    float_array: "[]float64",
    "2d_integer_array": "[][]int",
    "2d_string_array": "[][]string",
    "2d_float_array": "[][]float64"
  },
  rust: {
    integer: "i32",
    string: "String",
    float: "f64",
    boolean: "bool",
    integer_array: "Vec<i32>",
    string_array: "Vec<String>",
    float_array: "Vec<f64>",
    "2d_integer_array": "Vec<Vec<i32>>",
    "2d_string_array": "Vec<Vec<String>>",
    "2d_float_array": "Vec<Vec<f64>>"
  },
  php: {
    integer: "int",
    string: "string",
    float: "float",
    boolean: "bool",
    integer_array: "array",
    string_array: "array",
    float_array: "array",
    "2d_integer_array": "array",
    "2d_string_array": "array",
    "2d_float_array": "array"
  },
  ruby: {
    integer: "Integer",
    string: "String",
    float: "Float",
    boolean: "Boolean",
    integer_array: "Array",
    string_array: "Array",
    float_array: "Array",
    "2d_integer_array": "Array",
    "2d_string_array": "Array",
    "2d_float_array": "Array"
  },
  swift: {
    integer: "Int",
    string: "String",
    float: "Double",
    boolean: "Bool",
    integer_array: "[Int]",
    string_array: "[String]",
    float_array: "[Double]",
    "2d_integer_array": "[[Int]]",
    "2d_string_array": "[[String]]",
    "2d_float_array": "[[Double]]"
  },
  shell: {
    integer: "integer",
    string: "string",
    float: "float",
    boolean: "boolean",
    integer_array: "array",
    string_array: "array",
    float_array: "array",
    "2d_integer_array": "array",
    "2d_string_array": "array",
    "2d_float_array": "array"
  }
};



function getDefaultReturnValue(normLang, retType) {
  if (normLang === "python") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "False";
    if (retType === "string") return '""';
    return "[]";
  }
  if (normLang === "javascript" || normLang === "typescript") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    return "[]";
  }
  if (normLang === "java") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    if (retType.includes("2d")) {
      const baseType = retType.includes("integer") ? "int" : retType.includes("float") ? "double" : "String";
      return `new ${baseType}[0][0]`;
    } else {
      const baseType = retType.includes("integer") ? "int" : retType.includes("float") ? "double" : "String";
      return `new ${baseType}[0]`;
    }
  }
  if (normLang === "cpp") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    if (retType.includes("2d_integer")) return "vector<vector<int>>{}";
    if (retType.includes("2d_float")) return "vector<vector<double>>{}";
    if (retType.includes("2d_string")) return "vector<vector<string>>{}";
    if (retType.includes("integer")) return "vector<int>{}";
    if (retType.includes("float")) return "vector<double>{}";
    if (retType.includes("string")) return "vector<string>{}";
    return "0";
  }
  if (normLang === "c") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return "NULL";
    return "NULL";
  }
  if (normLang === "csharp") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    if (retType.includes("2d")) {
      const baseType = retType.includes("integer") ? "int" : retType.includes("float") ? "double" : "string";
      return `new ${baseType}[0,0]`;
    } else {
      const baseType = retType.includes("integer") ? "int" : retType.includes("float") ? "double" : "string";
      return `new ${baseType}[0]`;
    }
  }
  if (normLang === "go") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    if (retType.includes("2d_integer")) return "[][]int{}";
    if (retType.includes("2d_float")) return "[][]float64{}";
    if (retType.includes("2d_string")) return "[][]string{}";
    if (retType.includes("integer")) return "[]int{}";
    if (retType.includes("float")) return "[]float64{}";
    if (retType.includes("string")) return "[]string{}";
    return "0";
  }
  if (normLang === "rust") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return 'String::new()';
    return "vec![]";
  }
  if (normLang === "php") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    return "[]";
  }
  if (normLang === "ruby") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    return "[]";
  }
  if (normLang === "swift") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "false";
    if (retType === "string") return '""';
    if (retType.includes("2d_integer")) return "[[Int]]()";
    if (retType.includes("2d_float")) return "[[Double]]()";
    if (retType.includes("2d_string")) return "[[String]]()";
    if (retType.includes("integer")) return "[Int]()";
    if (retType.includes("float")) return "[Double]()";
    if (retType.includes("string")) return "[String]()";
    return "0";
  }
  if (normLang === "shell") {
    if (retType === "integer") return "0";
    if (retType === "float") return "0.0";
    if (retType === "boolean") return "0";
    if (retType === "string") return '""';
    return '""';
  }
  return "0";
}

export function generateBoilerplate(langKey, config, langDataType) {
  const normLang = langKey;
  const funcName = config?.function_name || "solve";
  const params = config?.arguments || config?.parameters || [];
  const retType = config?.return_type || "integer";

  // Resolve a type token: prefer DB-driven langDataType for base types,
  // fall back to hardcoded NATIVE_TYPES (which also covers array types).
  const getNativeType = (t) => {
    const baseTypes = ['integer', 'float', 'string', 'boolean'];
    if (langDataType && baseTypes.includes(t) && langDataType[t]) {
      return langDataType[t];
    }
    return NATIVE_TYPES[normLang]?.[t] || t;
  };

  const nativeRet = getNativeType(retType);
  const defaultRet = getDefaultReturnValue(normLang, retType);

  let paramsStr = "";
  let paramsTypedStr = "";

  if (normLang === "python") {
    const pList = params.map(p => `${p.name}: ${getNativeType(p.type)}`);
    paramsStr = pList.join(", ");
    return `class Solution:\n    def ${funcName}(self, ${paramsStr}) -> ${nativeRet}:\n        # Write your code here\n        return ${defaultRet}`;
  }

  if (normLang === "javascript") {
    const pList = params.map(p => p.name);
    paramsStr = pList.join(", ");
    const docList = params.map(p => `@param {${getNativeType(p.type)}} ${p.name}`).join("\n     * ");
    return `class Solution {\n    /**\n     * ${docList}\n     * @return {${nativeRet}}\n     */\n    ${funcName}(${paramsStr}) {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "typescript") {
    const pList = params.map(p => `${p.name}: ${getNativeType(p.type)}`);
    paramsTypedStr = pList.join(", ");
    return `class Solution {\n    ${funcName}(${paramsTypedStr}): ${nativeRet} {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "java") {
    const pList = params.map(p => `${getNativeType(p.type)} ${p.name}`);
    paramsTypedStr = pList.join(", ");
    return `class Solution {\n    public ${nativeRet} ${funcName}(${paramsTypedStr}) {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "cpp") {
    const pList = params.map(p => `${getNativeType(p.type)} ${p.name}`);
    paramsTypedStr = pList.join(", ");
    return `#include <vector>\n#include <string>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    ${nativeRet} ${funcName}(${paramsTypedStr}) {\n        // Write your code here\n        return ${defaultRet};\n    }\n};`;
  }

  if (normLang === "c") {
    const pList = params.map(p => `${getNativeType(p.type)} ${p.name}`);
    paramsTypedStr = pList.join(", ");
    const usesBool = retType === "boolean" || params.some(p => p.type === "boolean");
    const stdboolInclude = usesBool ? "#include <stdbool.h>\n" : "";
    return `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n${stdboolInclude}\n${nativeRet} ${funcName}(${paramsTypedStr}) {\n    // Write your code here\n    return ${defaultRet};\n}`;
  }

  if (normLang === "csharp") {
    const pList = params.map(p => `${getNativeType(p.type)} ${p.name}`);
    paramsTypedStr = pList.join(", ");
    return `public class Solution {\n    public ${nativeRet} ${funcName}(${paramsTypedStr}) {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "go") {
    const pList = params.map(p => `${p.name} ${getNativeType(p.type)}`);
    paramsTypedStr = pList.join(", ");
    return `func ${funcName}(${paramsTypedStr}) ${nativeRet} {\n    // Write your code here\n    return ${defaultRet}\n}`;
  }

  if (normLang === "rust") {
    const pList = params.map(p => `${p.name}: ${getNativeType(p.type)}`);
    paramsTypedStr = pList.join(", ");
    return `struct Solution;\n\nimpl Solution {\n    pub fn ${funcName}(${paramsTypedStr}) -> ${nativeRet} {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "php") {
    const pList = params.map(p => `$${p.name}`);
    paramsTypedStr = pList.join(", ");
    return `<?php\n\nclass Solution {\n    function ${funcName}(${paramsTypedStr}): ${nativeRet} {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "ruby") {
    const pList = params.map(p => p.name);
    paramsStr = pList.join(", ");
    return `def ${funcName}(${paramsStr})\n    # Write your code here\n    return ${defaultRet}\nend`;
  }

  if (normLang === "swift") {
    const pList = params.map(p => `_ ${p.name}: ${getNativeType(p.type)}`);
    paramsTypedStr = pList.join(", ");
    return `class Solution {\n    func ${funcName}(${paramsTypedStr}) -> ${nativeRet} {\n        // Write your code here\n        return ${defaultRet};\n    }\n}`;
  }

  if (normLang === "shell") {
    const pList = params.map((p, idx) => `#   $${idx + 1} (${p.name}): ${getNativeType(p.type)}`).join("\n");
    return `${funcName}() {\n    # Parameters:\n${pList}\n    # Write your code here\n    return ${defaultRet}\n}`;
  }

  if (normLang === "sql") {
    return config?.starter_sql || "-- Write your SQL query here\n";
  }

  return "";
}

export function wrapCode(sourceCode, lang, configJson) {
    if (!configJson) return sourceCode;
    
    let config = configJson;
    if (typeof config === 'string') {
        try {
            config = JSON.parse(config);
        } catch (e) {
            return sourceCode;
        }
    }

    const functionName = config.function_name || "solve";
    const params = config.arguments || config.parameters || [];
    const returnType = config.return_type || "integer";
    const normLang = lang;

    if (normLang === "sql") {
        return sourceCode;
    }

    if (normLang === "python") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype.includes('array')) {
                parseLines.push(`            ${pname} = json.loads(lines[${idx}])`);
            } else if (ptype === 'integer') {
                parseLines.push(`            ${pname} = int(lines[${idx}])`);
            } else if (ptype === 'float') {
                parseLines.push(`            ${pname} = float(lines[${idx}])`);
            } else if (ptype === 'boolean') {
                parseLines.push(`            ${pname} = lines[${idx}].lower() in ['true', '1']`);
            } else {
                parseLines.push(`            ${pname} = lines[${idx}]`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");
        return `import sys\nimport json\nfrom typing import List\n\n${sourceCode}\n\nif __name__ == '__main__':\n    try:\n        lines = [line.strip() for line in sys.stdin.read().splitlines()]\n        while len(lines) > 0 and lines[-1] == "":\n            lines.pop()\n        if len(lines) >= ${params.length}:\n${parseLines.join("\n")}\n            sol = Solution()\n            res = sol.${functionName}(${argsStr})\n            if isinstance(res, bool):\n                print(str(res).lower())\n            elif isinstance(res, float):\n                print(f"{res:.12f}".rstrip('0').rstrip('.'))\n            elif isinstance(res, (list, dict)):\n                print(json.dumps(res))\n            else:\n                print(res)\n    except Exception as e:\n        print(f"Error: {e}", file=sys.stderr)\n        sys.exit(1)`;
    }

    if (normLang === "javascript" || normLang === "typescript") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype.includes('array')) {
                parseLines.push(`        const ${pname} = JSON.parse(lines[${idx}]);`);
            } else if (ptype === 'integer') {
                parseLines.push(`        const ${pname} = parseInt(lines[${idx}], 10);`);
            } else if (ptype === 'float') {
                parseLines.push(`        const ${pname} = parseFloat(lines[${idx}]);`);
            } else if (ptype === 'boolean') {
                parseLines.push(`        const ${pname} = lines[${idx}].toLowerCase() === 'true' || lines[${idx}] === '1';`);
            } else {
                parseLines.push(`        const ${pname} = lines[${idx}];`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");
        return `const fs = require('fs');\n\n${sourceCode}\n\ntry {\n    const input = fs.readFileSync(0, 'utf-8');\n    const lines = input.split(/\\r?\\n/).map(s => s.trim()).filter(s => s.length > 0);\n    if (lines.length >= ${params.length}) {\n${parseLines.join("\n")}\n        const sol = new Solution();\n        const res = sol.${functionName}(${argsStr});\n        if (typeof res === 'object') {\n            console.log(JSON.stringify(res));\n        } else if (typeof res === 'number' && !Number.isInteger(res)) {\n            console.log(Number(res.toFixed(12)));\n        } else {\n            console.log(res);\n        }\n    }\n} catch (err) {\n    console.error("Error: " + err.message);\n    process.exit(1);\n}`;
    }

    if (normLang === "java") {
        const parseHelpers = `
    private static int[] parseIntegerArray(String s) {
        s = s.trim().replaceAll("[\\\\\\\\[\\\\\\\\]\\\\\\\\s]", "");
        if (s.isEmpty()) return new int[0];
        String[] parts = s.split(",");
        int[] res = new int[parts.length];
        for (int i = 0; i < parts.length; i++) res[i] = Integer.parseInt(parts[i]);
        return res;
    }
    private static double[] parseFloatArray(String s) {
        s = s.trim().replaceAll("[\\\\\\\\[\\\\\\\\]\\\\\\\\s]", "");
        if (s.isEmpty()) return new double[0];
        String[] parts = s.split(",");
        double[] res = new double[parts.length];
        for (int i = 0; i < parts.length; i++) res[i] = Double.parseDouble(parts[i]);
        return res;
    }
    private static String[] parseStringArray(String s) {
        s = s.trim();
        if (s.startsWith("[")) s = s.substring(1);
        if (s.endsWith("]")) s = s.substring(0, s.length() - 1);
        if (s.isEmpty()) return new String[0];
        String[] parts = s.split(",");
        String[] res = new String[parts.length];
        for (int i = 0; i < parts.length; i++) {
            String p = parts[i].trim();
            if (p.startsWith("\\\\\\\"") && p.endsWith("\\\\\\\"")) p = p.substring(1, p.length() - 1);
            if (p.startsWith("'") && p.endsWith("'")) p = p.substring(1, p.length() - 1);
            res[i] = p;
        }
        return res;
    }
    private static int[][] parse2DIntegerArray(String s) {
        s = s.trim();
        if (s.length() <= 2) return new int[0][0];
        s = s.substring(2, s.length() - 2);
        String[] rows = s.split("\\\\\\\\],\\\\\\\\s*\\\\\\\\[");
        int[][] res = new int[rows.length][];
        for (int i = 0; i < rows.length; i++) res[i] = parseIntegerArray(rows[i]);
        return res;
    }
    private static double[][] parse2DFloatArray(String s) {
        s = s.trim();
        if (s.length() <= 2) return new double[0][0];
        s = s.substring(2, s.length() - 2);
        String[] rows = s.split("\\\\\\\\],\\\\\\\\s*\\\\\\\\[");
        double[][] res = new double[rows.length][];
        for (int i = 0; i < rows.length; i++) res[i] = parseFloatArray(rows[i]);
        return res;
    }
    private static String[][] parse2DStringArray(String s) {
        s = s.trim();
        if (s.length() <= 2) return new String[0][0];
        s = s.substring(2, s.length() - 2);
        String[] rows = s.split("\\\\\\\\],\\\\\\\\s*\\\\\\\\[");
        String[][] res = new String[rows.length][];
        for (int i = 0; i < rows.length; i++) res[i] = parseStringArray(rows[i]);
        return res;
    }
    private static String formatResult(Object res) {
        if (res == null) return "";
        if (res instanceof int[]) return Arrays.toString((int[])res);
        if (res instanceof double[]) return Arrays.toString((double[])res);
        if (res instanceof String[]) return Arrays.toString((String[])res);
        if (res instanceof int[][]) {
            StringBuilder sb = new StringBuilder("[");
            int[][] arr = (int[][])res;
            for (int i=0; i<arr.length; i++) {
                sb.append(Arrays.toString(arr[i]));
                if (i < arr.length - 1) sb.append(",");
            }
            sb.append("]");
            return sb.toString();
        }
        if (res instanceof double[][]) {
            StringBuilder sb = new StringBuilder("[");
            double[][] arr = (double[][])res;
            for (int i=0; i<arr.length; i++) {
                sb.append(Arrays.toString(arr[i]));
                if (i < arr.length - 1) sb.append(",");
            }
            sb.append("]");
            return sb.toString();
        }
        if (res instanceof String[][]) {
            StringBuilder sb = new StringBuilder("[");
            String[][] arr = (String[][])res;
            for (int i=0; i<arr.length; i++) {
                sb.append(Arrays.toString(arr[i]));
                if (i < arr.length - 1) sb.append(",");
            }
            sb.append("]");
            return sb.toString();
        }
        if (res instanceof Double || res instanceof Float) {
            double d = ((Number)res).doubleValue();
            String s = String.format(Locale.US, "%.12f", d);
            while (s.endsWith("0")) s = s.substring(0, s.length() - 1);
            if (s.endsWith(".")) s = s.substring(0, s.length() - 1);
            return s;
        }
        return res.toString();
    }
`;

        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`            int ${pname} = Integer.parseInt(lines.get(${idx}));`);
            } else if (ptype === 'float') {
                parseLines.push(`            double ${pname} = Double.parseDouble(lines.get(${idx}));`);
            } else if (ptype === 'boolean') {
                parseLines.push(`            boolean ${pname} = lines.get(${idx}).toLowerCase().equals("true") || lines.get(${idx}).equals("1");`);
            } else if (ptype === 'string') {
                parseLines.push(`            String ${pname} = lines.get(${idx});`);
            } else if (ptype === 'integer_array') {
                parseLines.push(`            int[] ${pname} = parseIntegerArray(lines.get(${idx}));`);
            } else if (ptype === 'float_array') {
                parseLines.push(`            double[] ${pname} = parseFloatArray(lines.get(${idx}));`);
            } else if (ptype === 'string_array') {
                parseLines.push(`            String[] ${pname} = parseStringArray(lines.get(${idx}));`);
            } else if (ptype === '2d_integer_array') {
                parseLines.push(`            int[][] ${pname} = parse2DIntegerArray(lines.get(${idx}));`);
            } else if (ptype === '2d_float_array') {
                parseLines.push(`            double[][] ${pname} = parse2DFloatArray(lines.get(${idx}));`);
            } else if (ptype === '2d_string_array') {
                parseLines.push(`            String[][] ${pname} = parse2DStringArray(lines.get(${idx}));`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");
        return `import java.util.*;\nimport java.io.*;\n\n${sourceCode}\n\npublic class Main {\n${parseHelpers}\n    public static void main(String[] args) {\n        try {\n            BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n            List<String> lines = new ArrayList<>();\n            String line;\n            while ((line = br.readLine()) != null) {\n                lines.add(line.trim());\n            }\n            if (lines.size() >= ${params.length}) {\n${parseLines.join("\n")}\n                Solution sol = new Solution();\n                Object res = sol.${functionName}(${argsStr});\n                System.out.println(formatResult(res));\n            }\n        } catch (Exception e) {\n            System.err.println("Error: " + e.getMessage());\n            System.exit(1);\n        }\n    }\n}`;
    }

    if (normLang === "cpp") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`        int ${pname} = stoi(lines[${idx}]);`);
            } else if (ptype === 'float') {
                parseLines.push(`        double ${pname} = stod(lines[${idx}]);`);
            } else if (ptype === 'boolean') {
                parseLines.push(`        string ${pname}_str = lines[${idx}];\n        transform(${pname}_str.begin(), ${pname}_str.end(), ${pname}_str.begin(), ::tolower);\n        bool ${pname} = ${pname}_str == "true" || ${pname}_str == "1";`);
            } else if (ptype === 'string') {
                parseLines.push(`        string ${pname} = lines[${idx}];`);
            } else if (ptype === 'integer_array') {
                parseLines.push(`        vector<int> ${pname} = parseIntegerArray(lines[${idx}]);`);
            } else if (ptype === 'float_array') {
                parseLines.push(`        vector<double> ${pname} = parseFloatArray(lines[${idx}]);`);
            } else if (ptype === 'string_array') {
                parseLines.push(`        vector<string> ${pname} = parseStringArray(lines[${idx}]);`);
            } else if (ptype === '2d_integer_array') {
                parseLines.push(`        vector<vector<int>> ${pname} = parse2DIntegerArray(lines[${idx}]);`);
            } else if (ptype === '2d_float_array') {
                parseLines.push(`        vector<vector<double>> ${pname} = parse2DFloatArray(lines[${idx}]);`);
            } else if (ptype === '2d_string_array') {
                parseLines.push(`        vector<vector<string>> ${pname} = parse2DStringArray(lines[${idx}]);`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");
        return `
#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <algorithm>

using namespace std;

string stripBrackets(string s) {
    s.erase(remove(s.begin(), s.end(), '['), s.end());
    s.erase(remove(s.begin(), s.end(), ']'), s.end());
    s.erase(remove(s.begin(), s.end(), ' '), s.end());
    s.erase(remove(s.begin(), s.end(), '\\r'), s.end());
    s.erase(remove(s.begin(), s.end(), '\\n'), s.end());
    return s;
}

vector<int> parseIntegerArray(string s) {
    s = stripBrackets(s);
    if (s.empty()) return {};
    vector<int> res;
    stringstream ss(s);
    string token;
    while (getline(ss, token, ',')) res.push_back(stoi(token));
    return res;
}

vector<double> parseFloatArray(string s) {
    s = stripBrackets(s);
    if (s.empty()) return {};
    vector<double> res;
    stringstream ss(s);
    string token;
    while (getline(ss, token, ',')) res.push_back(stod(token));
    return res;
}

vector<string> parseStringArray(string s) {
    s = stripBrackets(s);
    if (s.empty()) return {};
    vector<string> res;
    stringstream ss(s);
    string token;
    while (getline(ss, token, ',')) {
        if (token.front() == '"' && token.back() == '"') token = token.substr(1, token.length() - 2);
        res.push_back(token);
    }
    return res;
}

vector<vector<int>> parse2DIntegerArray(string s) {
    vector<vector<int>> res;
    size_t i = 0;
    while (i < s.length()) {
        if (s[i] == '[') {
            size_t j = s.find(']', i);
            if (j != string::npos) {
                string sub = s.substr(i, j - i + 1);
                if (sub.find('[', 1) == string::npos) res.push_back(parseIntegerArray(sub));
                i = j + 1;
            } else break;
        } else i++;
    }
    return res;
}

vector<vector<double>> parse2DFloatArray(string s) {
    vector<vector<double>> res;
    size_t i = 0;
    while (i < s.length()) {
        if (s[i] == '[') {
            size_t j = s.find(']', i);
            if (j != string::npos) {
                string sub = s.substr(i, j - i + 1);
                if (sub.find('[', 1) == string::npos) res.push_back(parseFloatArray(sub));
                i = j + 1;
            } else break;
        } else i++;
    }
    return res;
}

vector<vector<string>> parse2DStringArray(string s) {
    vector<vector<string>> res;
    size_t i = 0;
    while (i < s.length()) {
        if (s[i] == '[') {
            size_t j = s.find(']', i);
            if (j != string::npos) {
                string sub = s.substr(i, j - i + 1);
                if (sub.find('[', 1) == string::npos) res.push_back(parseStringArray(sub));
                i = j + 1;
            } else break;
        } else i++;
    }
    return res;
}

void printResult(bool val) { cout << (val ? "true" : "false") << endl; }
void printResult(int val) { cout << val << endl; }
void printResult(double val) {
    char buf[64];
    snprintf(buf, sizeof(buf), "%.12f", val);
    string s(buf);
    while (!s.empty() && s.back() == '0') s.pop_back();
    if (!s.empty() && s.back() == '.') s.pop_back();
    cout << s << endl;
}
void printResult(string val) { cout << val << endl; }
template <typename T>
void printResult(vector<T> val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << val[i];
        if (i < val.size() - 1) cout << ",";
    }
    cout << "]" << endl;
}
template <typename T>
void printResult(vector<vector<T>> val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); i++) {
        cout << "[";
        for (size_t j = 0; j < val[i].size(); j++) {
            cout << val[i][j];
            if (j < val[i].size() - 1) cout << ",";
        }
        cout << "]";
        if (i < val.size() - 1) cout << ",";
    }
    cout << "]" << endl;
}

${sourceCode}

int main() {
    vector<string> lines;
    string line;
    while (getline(cin, line)) {
        if (!line.empty()) lines.push_back(line);
    }
    if (lines.size() >= ${params.length}) {
${parseLines.join("\n")}
        Solution sol;
        auto res = sol.${functionName}(${argsStr});
        printResult(res);
    }
    return 0;
}
`;
    }

    if (normLang === "php") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype.includes('array')) {
                parseLines.push(`        $${pname} = json_decode($lines[${idx}], true);`);
            } else if (ptype === 'integer') {
                parseLines.push(`        $${pname} = (int)$lines[${idx}];`);
            } else if (ptype === 'float') {
                parseLines.push(`        $${pname} = (float)$lines[${idx}];`);
            } else if (ptype === 'boolean') {
                parseLines.push(`        $${pname} = in_array(strtolower($lines[${idx}]), ['true', '1']);`);
            } else {
                parseLines.push(`        $${pname} = $lines[${idx}];`);
            }
            args.push(`$${pname}`);
        });
        const argsStr = args.join(", ");

        let cleanSource = sourceCode.trim();
        if (cleanSource.startsWith("<?php")) {
            cleanSource = cleanSource.substring(5).trim();
        }
        if (cleanSource.startsWith("<?")) {
            cleanSource = cleanSource.substring(2).trim();
        }
        if (cleanSource.endsWith("?>")) {
            cleanSource = cleanSource.substring(0, cleanSource.length - 2).trim();
        }

        return `<?php\n\n${cleanSource}\n\n$stdin = fopen('php://stdin', 'r');\n$lines = [];\nwhile (($line = fgets($stdin)) !== false) {\n    $lines[] = trim($line);\n}\nfclose($stdin);\n\nif (count($lines) >= ${params.length}) {\n${parseLines.join("\n")}\n    $sol = new Solution();\n    $res = $sol->${functionName}(${argsStr});\n    if (is_bool($res)) {\n        echo $res ? "true" : "false";\n    } elseif (is_array($res)) {\n        echo json_encode($res);\n    } else {\n        echo $res;\n    }\n}\n`;
    }

    if (normLang === "c") {
        const parseLines = [];
        const args = [];
        const cleanupLines = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`    int ${pname} = atoi(lines[${idx}]);`);
            } else if (ptype === 'float') {
                parseLines.push(`    double ${pname} = atof(lines[${idx}]);`);
            } else if (ptype === 'boolean') {
                parseLines.push(`    bool ${pname} = (strcasecmp(lines[${idx}], "true") == 0 || strcmp(lines[${idx}], "1") == 0);`);
            } else if (ptype === 'string') {
                parseLines.push(`    char* ${pname} = lines[${idx}];`);
            } else if (ptype === 'integer_array') {
                parseLines.push(`    int ${pname}_size = 0;\n    int* ${pname} = parseIntegerArray(lines[${idx}], &${pname}_size);`);
                cleanupLines.push(`    free(${pname});`);
            } else {
                parseLines.push(`    char* ${pname} = lines[${idx}];`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");
        const parseHelpers = `\nint* parseIntegerArray(const char* s, int* out_size) {\n    int cap = 10;\n    int* arr = (int*)malloc(cap * sizeof(int));\n    int len = 0;\n    const char* p = s;\n    while (*p) {\n        if (isdigit((unsigned char)*p) || *p == '-') {\n            if (len >= cap) {\n                cap *= 2;\n                arr = (int*)realloc(arr, cap * sizeof(int));\n            }\n            arr[len++] = atoi(p);\n            while (*p && (isdigit((unsigned char)*p) || *p == '-' || *p == '.')) p++;\n        } else {\n            p++;\n        }\n    }\n    *out_size = len;\n    return arr;\n}\ndouble* parseFloatArray(const char* s, int* out_size) {\n    int cap = 10;\n    double* arr = (double*)malloc(cap * sizeof(double));\n    int len = 0;\n    const char* p = s;\n    while (*p) {\n        if (isdigit((unsigned char)*p) || *p == '-') {\n            if (len >= cap) {\n                cap *= 2;\n                arr = (double*)realloc(arr, cap * sizeof(double));\n            }\n            arr[len++] = atof(p);\n            while (*p && (isdigit((unsigned char)*p) || *p == '-' || *p == '.')) p++;\n        } else {\n            p++;\n        }\n    }\n    *out_size = len;\n    return arr;\n}\n`;

        let printStmt = "";
        if (returnType === 'boolean') {
            printStmt = `printf("%s\\n", res ? "true" : "false");`;
        } else if (returnType === 'float') {
            printStmt = `char buf[64]; snprintf(buf, sizeof(buf), "%.12f", res); int len = strlen(buf); while(len > 0 && buf[len-1] == '0') { buf[len-1] = 0; len--; } if(len > 0 && buf[len-1] == '.') { buf[len-1] = 0; } printf("%s\\n", buf);`;
        } else if (returnType === 'string') {
            printStmt = `printf("%s\\n", res);`;
        } else {
            printStmt = `printf("%d\\n", res);`;
        }

        const usesBoolWrap = returnType === 'boolean' || params.some(p => p.type === 'boolean');
        const stdboolWrap = usesBoolWrap ? "#include <stdbool.h>\n" : "";
        const nativeRet = returnType === 'boolean' ? 'bool' : (NATIVE_TYPES.c[returnType] || "int");

        return `\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <ctype.h>\n${stdboolWrap}\n${parseHelpers}\n\n${sourceCode}\n\nint main() {\n    char lines[20][1024];\n    int count = 0;\n    while (count < 20 && fgets(lines[count], sizeof(lines[count]), stdin)) {\n        lines[count][strcspn(lines[count], "\\r\\n")] = 0;\n        int len = strlen(lines[count]);\n        while (len > 0 && (lines[count][len - 1] == ' ' || lines[count][len - 1] == '\\t' || lines[count][len - 1] == '\\r' || lines[count][len - 1] == '\\n')) {\n            lines[count][len - 1] = 0;\n            len--;\n        }\n        if (strlen(lines[count]) > 0) {\n            count++;\n        }\n    }\n    if (count >= ${params.length}) {\n${parseLines.join("\n")}\n        ${nativeRet} res = ${functionName}(${argsStr});\n        ${printStmt}\n${cleanupLines.join("\n")}\n    }\n    return 0;\n}\n`;
    }

    if (normLang === "csharp") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`        int ${pname} = int.Parse(lines[${idx}]);`);
            } else if (ptype === 'float') {
                parseLines.push(`        double ${pname} = double.Parse(lines[${idx}]);`);
            } else if (ptype === 'boolean') {
                parseLines.push(`        bool ${pname} = lines[${idx}].ToLower() == "true" || lines[${idx}] == "1";`);
            } else if (ptype === 'string') {
                parseLines.push(`        string ${pname} = lines[${idx}];`);
            } else if (ptype === 'integer_array') {
                parseLines.push(`        int[] ${pname} = lines[${idx}].Trim('[', ']').Split(',').Select(int.Parse).ToArray();`);
            } else if (ptype === 'float_array') {
                parseLines.push(`        double[] ${pname} = lines[${idx}].Trim('[', ']').Split(',').Select(double.Parse).ToArray();`);
            } else {
                parseLines.push(`        string ${pname} = lines[${idx}];`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");

        return `\nusing System;\nusing System.IO;\nusing System.Collections.Generic;\nusing System.Linq;\nusing System.Globalization;\n\n${sourceCode}\n\npublic class Program {\n    public static void Main(string[] args) {\n        List<string> lines = new List<string>();\n        string line;\n        while ((line = Console.ReadLine()) != null) {\n            if (!string.IsNullOrEmpty(line)) {\n                lines.Add(line.Trim());\n            }\n        }\n        if (lines.Count >= ${params.length}) {\n    ${parseLines.join("\n")}\n            Solution sol = new Solution();\n            var res = sol.${functionName}(${argsStr});\n            if (res is bool) {\n                Console.WriteLine(((bool)res) ? "true" : "false");\n            } else if (res is double || res is float) {\n                double d = Convert.ToDouble(res);\n                Console.WriteLine(d.ToString("0.############", CultureInfo.InvariantCulture));\n            } else if (res is System.Collections.IEnumerable && !(res is string)) {\n                Console.WriteLine("[" + string.Join(",", ((System.Collections.IEnumerable)res).Cast<object>()) + "]");\n            } else {\n                Console.WriteLine(res);\n            }\n        }\n    }\n}\n`;
    }

    if (normLang === "go") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`    ${pname}, _ := strconv.Atoi(lines[${idx}])`);
            } else if (ptype === 'float') {
                parseLines.push(`    ${pname}, _ := strconv.ParseFloat(lines[${idx}], 64)`);
            } else if (ptype === 'boolean') {
                parseLines.push(`    ${pname} := strings.ToLower(lines[${idx}]) == "true" || lines[${idx}] == "1"`);
            } else if (ptype === 'string') {
                parseLines.push(`    ${pname} := lines[${idx}]`);
            } else {
                parseLines.push(`    ${pname} := lines[${idx}]`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");

        let printStmt = `fmt.Println(res)`;
        if (returnType === 'float') {
            printStmt = `s := fmt.Sprintf("%.12f", res)\n        s = strings.TrimRight(s, "0")\n        s = strings.TrimRight(s, ".")\n        fmt.Println(s)`;
        }
        return `\npackage main\n\nimport (\n    "fmt"\n    "bufio"\n    "os"\n    "strconv"\n    "strings"\n)\n\n${sourceCode}\n\nfunc main() {\n    var lines []string\n    scanner := bufio.NewScanner(os.Stdin)\n    for scanner.Scan() {\n        text := strings.TrimSpace(scanner.Text())\n        if len(text) > 0 {\n            lines = append(lines, text)\n        }\n    }\n    if len(lines) >= ${params.length} {\n${parseLines.join("\n")}\n        res := ${functionName}(${argsStr})\n        ${printStmt}\n    }\n}\n`;
    }

    if (normLang === "rust") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`    let ${pname}: i32 = lines[${idx}].parse().unwrap_or(0);`);
            } else if (ptype === 'float') {
                parseLines.push(`    let ${pname}: f64 = lines[${idx}].parse().unwrap_or(0.0);`);
            } else if (ptype === 'boolean') {
                parseLines.push(`    let ${pname}: bool = lines[${idx}].to_lowercase() == "true" || lines[${idx}] == "1";`);
            } else if (ptype === 'string') {
                parseLines.push(`    let ${pname}: String = lines[${idx}].clone();`);
            } else {
                parseLines.push(`    let ${pname} = &lines[${idx}];`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");

        return `\nuse std::io::{self, BufRead};\n\n${sourceCode}\n\nfn main() {\n    let stdin = io::stdin();\n    let lines: Vec<String> = stdin.lock().lines()\n        .map(|l| l.unwrap().trim().to_string())\n        .filter(|l| !l.is_empty())\n        .collect();\n    if lines.len() >= ${params.length} {\n${parseLines.join("\n")}\n        let res = Solution::${functionName}(${argsStr});\n        println!("{}", res);\n    }\n}\n`;
    }

    if (normLang === "ruby") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`    ${pname} = lines[${idx}].to_i`);
            } else if (ptype === 'float') {
                parseLines.push(`    ${pname} = lines[${idx}].to_f`);
            } else if (ptype === 'boolean') {
                parseLines.push(`    ${pname} = lines[${idx}].downcase == "true" || lines[${idx}] == "1"`);
            } else {
                parseLines.push(`    ${pname} = lines[${idx}]`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");

        return `\n${sourceCode}\n\nlines = ARGF.read.split("\\n").map(&:strip).reject(&:empty?)\nif lines.length >= ${params.length}\n${parseLines.join("\n")}\n    res = ${functionName}(${argsStr})\n    puts res\nend\n`;
    }

    if (normLang === "swift") {
        const parseLines = [];
        const args = [];
        params.forEach((p, idx) => {
            const ptype = p.type;
            const pname = p.name;
            if (ptype === 'integer') {
                parseLines.push(`    let ${pname} = Int(lines[${idx}].trimmingCharacters(in: .whitespacesAndNewlines)) ?? 0`);
            } else if (ptype === 'float') {
                parseLines.push(`    let ${pname} = Double(lines[${idx}].trimmingCharacters(in: .whitespacesAndNewlines)) ?? 0.0`);
            } else if (ptype === 'boolean') {
                parseLines.push(`    let ${pname} = lines[${idx}].lowercased() == "true" || lines[${idx}] == "1"`);
            } else {
                parseLines.push(`    let ${pname} = lines[${idx}]`);
            }
            args.push(pname);
        });
        const argsStr = args.join(", ");

        return `\nimport Foundation\n\n${sourceCode}\n\nvar lines: [String] = []\nwhile let line = readLine() {\n    let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)\n    if !trimmed.isEmpty {\n        lines.append(trimmed)\n    }\n}\n\nif lines.count >= ${params.length} {\n${parseLines.join("\n")}\n    let sol = Solution()\n    let res = sol.${functionName}(${argsStr})\n    print(res)\n}\n`;
    }

    if (normLang === "shell") {
        const args = [];
        for (let idx = 0; idx < params.length; idx++) {
            args.push(`"\${lines[${idx}]}"`);
        }
        const argsStr = args.join(" ");

        return `\n${sourceCode}\n\nlines=()\nwhile IFS= read -r line || [[ -n "$line" ]]; do\n    trimmed=$(echo "$line" | xargs)\n    if [[ -n "$trimmed" ]]; then\n        lines+=("$trimmed")\n    fi\ndone\n\nif [[ \${#lines[@]} -ge ${params.length} ]]; then\n    ${functionName} ${argsStr}\nfi\n`;
    }

    return sourceCode;
}

export function parseSqlOutputToJson(stdoutText) {
    if (!stdoutText || typeof stdoutText !== 'string') {
        return { columns: [], rows: [] };
    }

    const lines = stdoutText
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);

    if (lines.length === 0) {
        return { columns: [], rows: [] };
    }

    const headerLine = lines[0];
    const columns = headerLine.split('|').map(col => col.trim());

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const rowCells = lines[i].split('|').map(cell => {
            const trimmed = cell.trim();
            if (trimmed === '' || ['null', '(null)', 'none', 'nil'].includes(trimmed.toLowerCase())) {
                return null;
            }
            if (/^-?\d+$/.test(trimmed)) {
                const intVal = parseInt(trimmed, 10);
                if (!isNaN(intVal) && String(intVal) === trimmed) return intVal;
            }
            if (/^-?\d+\.\d+$/.test(trimmed)) {
                const floatVal = parseFloat(trimmed);
                if (!isNaN(floatVal)) return floatVal;
            }
            return trimmed;
        });
        rows.push(rowCells);
    }

    return { columns, rows };
}

export function normalizeExpectedSqlJson(expectedInput) {
    if (!expectedInput) return { columns: [], rows: [] };

    if (typeof expectedInput === 'object') {
        if (Array.isArray(expectedInput)) {
            return { columns: [], rows: expectedInput };
        }
        return {
            columns: Array.isArray(expectedInput.columns) ? expectedInput.columns : (expectedInput.expected_result?.columns || []),
            rows: Array.isArray(expectedInput.rows) ? expectedInput.rows : (expectedInput.expected_result?.rows || [])
        };
    }

    if (typeof expectedInput === 'string') {
        const trimmed = expectedInput.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                return normalizeExpectedSqlJson(parsed);
            } catch (e) {
                // Fallthrough to text parsing
            }
        }

        return parseSqlOutputToJson(trimmed);
    }

    return { columns: [], rows: [] };
}

export function compareSqlJson(actualInput, expectedInput, configOptions = {}) {
    const actualJson = typeof actualInput === 'object' && actualInput !== null ? actualInput : parseSqlOutputToJson(actualInput);
    const expectedJson = normalizeExpectedSqlJson(expectedInput);

    const orderMatters = configOptions.order_matters !== undefined ? Boolean(configOptions.order_matters) : (configOptions.order_matters ?? false);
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

export function compareOutputs(actual, expected, returnType = 'string', configOptions = {}) {
    if (actual === null || actual === undefined) actual = '';
    if (expected === null || expected === undefined) expected = '';

    if (returnType === 'sql' || returnType === 'table') {
        return compareSqlJson(actual, expected, configOptions);
    }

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
}

