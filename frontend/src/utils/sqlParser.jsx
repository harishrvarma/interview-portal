import React from 'react';

export const parseDdlSchema = (ddlText) => {
  if (!ddlText) return [];
  const tables = [];
  const createTableRegex = /CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]*?)\);/gi;
  let match;

  while ((match = createTableRegex.exec(ddlText)) !== null) {
    const tableName = match[1];
    const columnDefinitions = match[2];
    const columns = [];
    const rawCols = [];
    let currentPart = "";
    let parenCount = 0;

    for (let i = 0; i < columnDefinitions.length; i++) {
      const char = columnDefinitions[i];
      if (char === '(') parenCount++;
      if (char === ')') parenCount--;

      if (char === ',' && parenCount === 0) {
        rawCols.push(currentPart.trim());
        currentPart = "";
      } else {
        currentPart += char;
      }
    }
    if (currentPart.trim()) {
      rawCols.push(currentPart.trim());
    }

    for (const colDef of rawCols) {
      const upperDef = colDef.toUpperCase();
      if (upperDef.startsWith('PRIMARY KEY') || upperDef.startsWith('FOREIGN KEY') || upperDef.startsWith('UNIQUE') || upperDef.startsWith('CONSTRAINT') || upperDef.startsWith('KEY')) {
        continue;
      }
      const tokens = colDef.trim().split(/\s+/);
      if (tokens.length >= 2) {
        const colName = tokens[0].replace(/[`"']/g, '');
        const typeTokens = [];
        for (const t of tokens.slice(1)) {
          const ut = t.toUpperCase();
          if (['PRIMARY', 'KEY', 'NOT', 'NULL', 'AUTO_INCREMENT', 'UNIQUE', 'DEFAULT', 'REFERENCES'].includes(ut)) {
            break;
          }
          typeTokens.push(t);
        }
        const colType = typeTokens.join(" ") || "VARCHAR";
        columns.push({ name: colName, type: colType });
      }
    }
    tables.push({ tableName, columns });
  }
  return tables;
};

export const parseInsertData = (insertText) => {
  if (!insertText) return [];
  const results = [];
  const insertRegex = /INSERT\s+INTO\s+(\w+)\s*(?:\(([^)]+)\))?\s*VALUES\s*([\s\S]+?);/gi;
  let match;

  while ((match = insertRegex.exec(insertText)) !== null) {
    const tableName = match[1];
    const columnsStr = match[2];
    const valuesStr = match[3];

    let columns = [];
    if (columnsStr) {
      columns = columnsStr.split(',').map(c => c.trim().replace(/[`"']/g, ''));
    }

    const rows = [];
    let currentValStr = "";
    let inParen = false;
    let inQuote = false;
    let quoteChar = null;

    for (let i = 0; i < valuesStr.length; i++) {
      const char = valuesStr[i];
      if ((char === "'" || char === '"') && valuesStr[i - 1] !== '\\') {
        if (!inQuote) {
          inQuote = true;
          quoteChar = char;
        } else if (char === quoteChar) {
          inQuote = false;
          quoteChar = null;
        }
      }
      if (char === '(' && !inQuote) {
        inParen = true;
        currentValStr = "";
      } else if (char === ')' && !inQuote) {
        inParen = false;
        const rowVals = [];
        let valBuffer = "";
        let valInQuote = false;
        let valQuoteChar = null;
        for (let j = 0; j < currentValStr.length; j++) {
          const valChar = currentValStr[j];
          if ((valChar === "'" || valChar === '"') && currentValStr[j - 1] !== '\\') {
            if (!valInQuote) {
              valInQuote = true;
              valQuoteChar = valChar;
            } else if (valChar === valQuoteChar) {
              valInQuote = false;
              valQuoteChar = null;
            }
          }
          if (valChar === ',' && !valInQuote) {
            rowVals.push(valBuffer.trim().replace(/^['"]|['"]$/g, ''));
            valBuffer = "";
          } else {
            valBuffer += valChar;
          }
        }
        if (valBuffer.trim()) {
          rowVals.push(valBuffer.trim().replace(/^['"]|['"]$/g, ''));
        }
        rows.push(rowVals);
      } else if (inParen) {
        currentValStr += char;
      }
    }
    if (columns.length === 0 && rows.length > 0) {
      columns = Array.from({ length: rows[0].length }, (_, i) => `Col ${i + 1}`);
    }
    results.push({ tableName, columns, rows });
  }
  return results;
};

export const getMergedInsertTables = (insertText) => {
  const parsed = parseInsertData(insertText);
  const tableMap = {};
  for (const item of parsed) {
    const { tableName, columns, rows } = item;
    if (!tableMap[tableName]) {
      tableMap[tableName] = { columns, rows: [] };
    }
    tableMap[tableName].rows.push(...rows);
  }
  return Object.keys(tableMap).map(tableName => ({
    tableName,
    columns: tableMap[tableName].columns,
    rows: tableMap[tableName].rows
  }));
};

export const renderInsertTables = (schemaSql, insertText) => {
  if (!insertText) return null;
  const schemaTables = parseDdlSchema(schemaSql || "");
  const schemaTableMap = {};
  for (const t of schemaTables) {
    schemaTableMap[t.tableName.toLowerCase()] = t.columns.map(c => c.name);
  }
  const insertedTables = getMergedInsertTables(insertText).map(table => {
    const matchedCols = schemaTableMap[table.tableName.toLowerCase()];
    return {
      ...table,
      columns: (matchedCols && matchedCols.length > 0) ? matchedCols : table.columns
    };
  });

  if (insertedTables.length === 0) return null;

  return (
    <div className="space-y-3">
      {insertedTables.map((table, tIdx) => (
        <div key={tIdx} className="border border-slate-150 rounded-xl overflow-hidden bg-slate-50/30">
          <div className="bg-slate-100/50 px-3 py-1.5 border-b border-slate-150 flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 font-mono">table: {table.tableName}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-150 bg-slate-50 text-slate-500 font-bold">
                  {table.columns.map((col, cIdx) => (
                    <th key={cIdx} className="px-3 py-2 font-mono text-xs">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150 font-medium">
                {table.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/50 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 font-mono text-slate-700 text-xs">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
};
