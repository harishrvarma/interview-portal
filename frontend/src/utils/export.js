import { callApi } from "@/lib/api";

/**
 * Reusable utility function to export any entity grid records as a CSV file.
 *
 * @param {object} options
 * @param {string} options.fetchUrl          - The API URL to fetch records (e.g., "/assessment-results/list")
 * @param {object} options.filterValues      - Currently active filters
 * @param {string} options.orderBy           - Sort by field code
 * @param {string} options.sortOrder         - Sort direction ("asc" | "desc")
 * @param {object[]} options.allColumns      - List of all columns for the entity
 * @param {string[]} options.visibleColumns  - Currently visible column codes
 * @param {any[]} options.selectedIds        - List of checked row IDs
 * @param {string} options.groupBy           - Group by column code (for rowspan logic)
 * @param {string[]} options.groupSpanColumns - Column codes to clear on duplicate rows of a group
 * @param {string} options.entityName        - Filename prefix for the downloaded CSV
 * @param {function} options.renderCell      - Grid cell renderer callback
 */
export async function exportGridToCsv({
  fetchUrl,
  filterValues,
  orderBy,
  sortOrder,
  allColumns = [],
  visibleColumns = [],
  selectedIds = [],
  groupBy,
  groupSpanColumns = [],
  entityName = "export",
  renderCell,
}) {
  if (!fetchUrl) return;

  // 1. Fetch ALL records matching the current filters and sort configuration
  const params = new URLSearchParams({
    page: 1,
    limit: 999999, // Fetch all records
    sort_by: orderBy || "",
    sort_dir: sortOrder || "desc",
  });

  // Serialize filter values (following the exact logic of doFetch in useCore)
  const body = {};
  Object.entries(filterValues || {}).forEach(([k, v]) => {
    if (Array.isArray(v)) {
      if (v.length > 0) body[k] = v.join(",");
    } else if (v !== "" && v !== undefined) {
      body[k] = v;
    }
  });

  const res = await callApi(`${fetchUrl}?${params}`, { method: "POST", body });
  const payload = res.data || res;
  const rows = payload.grid_rows || payload.data || (Array.isArray(payload) ? payload : []);

  // 2. Filter rows locally by checked IDs if any rows are selected in the UI
  let rowsToExport = rows;
  if (selectedIds && selectedIds.length > 0) {
    const idSet = new Set(selectedIds.map(String));
    rowsToExport = rows.filter((r) => idSet.has(String(r.id)));
  }

  // 3. Determine visible/active columns (excluding action-related columns)
  const activeColumns = allColumns.filter(
    (c) =>
      visibleColumns.includes(c.column_code) &&
      Number(c.is_enabled) === 1 &&
      c.column_code !== "actions" &&
      c.column_code !== "row_actions"
  );

  if (activeColumns.length === 0) {
    throw new Error("No visible columns selected for export.");
  }

  if (rowsToExport.length === 0) {
    throw new Error("No records found to export.");
  }

  // Helper function to recursively extract text content from React/JSX nodes
  const getReactNodeText = (node) => {
    if (node == null) return "";
    if (typeof node === "string" || typeof node === "number") {
      return String(node);
    }
    if (Array.isArray(node)) {
      return node.map(getReactNodeText).join(" ").trim();
    }
    if (node.props) {
      if (node.props.children !== undefined) {
        return getReactNodeText(node.props.children);
      }
      // If element is an Icon, ignore it or check if it has a tooltip
      if (node.props.icon) return "";
    }
    return "";
  };

  // 4. Value formatter (resolving names/option-labels for lookup fields)
  const getCellValue = (row, colCode, col) => {
    // If a custom renderCell handler is provided, call it to see if it yields custom text
    if (typeof renderCell === "function") {
      const rendered = renderCell(colCode, row, true);
      if (rendered !== undefined && rendered !== null) {
        if (typeof rendered === "string" || typeof rendered === "number") {
          return String(rendered);
        }
        const text = getReactNodeText(rendered);
        return text;
      }
    }

    const val = row[colCode];

    // Resolve labels for configuration dropdown/multiselect fields
    if (col?.options && col.options.length > 0) {
      const opt = col.options.find((o) => String(o.value) === String(val));
      if (opt) return opt.label;
    }

    if (val === undefined || val === null) return "—";
    return val;
  };

  const escapeCell = (val) => {
    if (val == null || val === "—") return "";
    const str = String(val).replace(/\r?\n/g, " ").trim();
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  // 5. Build CSV Content
  const csvLines = [activeColumns.map((c) => escapeCell(c.column_label)).join(",")];

  let lastGroupKey = null;
  rowsToExport.forEach((row) => {
    const currentGroupKey = groupBy ? row[groupBy] : null;
    const isDuplicate = groupBy && currentGroupKey === lastGroupKey;
    lastGroupKey = currentGroupKey;

    const cells = activeColumns.map((col) => {
      // Clear value if this is a merged/rowspanned column on a duplicate row of the group
      if (isDuplicate && groupSpanColumns.includes(col.column_code)) {
        return "";
      }
      return escapeCell(getCellValue(row, col.column_code, col));
    });
    csvLines.push(cells.join(","));
  });

  // 6. Trigger Browser Download
  const csvContent = csvLines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  link.setAttribute("href", url);
  link.setAttribute(
    "download",
    `${entityName.toLowerCase()}_export_${timestamp}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
