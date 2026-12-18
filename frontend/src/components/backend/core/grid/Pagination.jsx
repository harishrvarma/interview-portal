import coreConfig from "@/config/backend/core/grid";

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  onLimitChange,
  showPagination = true,
  showTotalRecords = false,
  totalRecords = 0,
  showSelectionControls = false,
  onSelectAll,
  onSelectNone,
  onVisibleAll,
  onVisibleNone,
  selectedCount = 0,
  isAllSelected = false,
  limitOptions = coreConfig.limitOptions
}) {
  const getPageNumbers = () => {
    if (totalPages <= 0) return [];

    const window = [];
    const start = Math.max(1, currentPage - 1);
    const end   = Math.min(totalPages, currentPage + 1);

    for (let i = start; i <= end; i++) window.push(i);

    const result = [...window];

    // Always append last page with ellipsis if not already in window
    if (end < totalPages) {
      if (end < totalPages - 1) result.push('...');
      result.push(totalPages);
    }

    return result;
  };

  const pages = getPageNumbers();
  const hasPagination = showPagination && totalPages > 0;
  const hasTotal = showTotalRecords;

  return (
    <div className={`flex items-center text-sm font-normal text-gray-500 ${showSelectionControls ? "justify-between w-full" : "gap-3.5"}`}>
      {/* ── Left Side: Selection Controls (Active when Mass Action mode is open) ── */}
      {showSelectionControls && (
        <div className="flex items-center gap-2.5 select-none">
          {/* Select: All | None */}
          <div className="flex items-center gap-1">
            <span className="font-normal text-gray-700">Select:</span>
            <button
              type="button"
              onClick={onSelectAll}
              className="text-orange-600 hover:text-orange-700 hover:underline font-normal px-1 py-0.5 rounded hover:bg-orange-50 transition-colors"
            >
              All
            </button>
            <span className="text-gray-300 font-light">|</span>
            <button
              type="button"
              onClick={onSelectNone}
              className="text-orange-600 hover:text-orange-700 hover:underline font-normal px-1 py-0.5 rounded hover:bg-orange-50 transition-colors"
            >
              None
            </button>
          </div>

          <span className="text-gray-300 font-light">|</span>

          {/* Visible: All | None */}
          <div className="flex items-center gap-1">
            <span className="font-normal text-gray-700">Visible:</span>
            <button
              type="button"
              onClick={onVisibleAll}
              className="text-orange-600 hover:text-orange-700 hover:underline font-normal px-1 py-0.5 rounded hover:bg-orange-50 transition-colors"
            >
              All
            </button>
            <span className="text-gray-300 font-light">|</span>
            <button
              type="button"
              onClick={onVisibleNone}
              className="text-orange-600 hover:text-orange-700 hover:underline font-normal px-1 py-0.5 rounded hover:bg-orange-50 transition-colors"
            >
              None
            </button>
          </div>

          {/* Selection Badge / Count */}
          {(selectedCount > 0 || isAllSelected) && (
            <span className="ml-1 text-sm font-normal text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-200 shadow-2xs">
              {isAllSelected ? `All ${totalRecords} selected` : `${selectedCount} selected`}
            </span>
          )}
        </div>
      )}

      {/* ── Right Side: Pagination & Total Records ── */}
      <div className="flex items-center gap-3.5 ml-auto">
        {/* 1. Page buttons */}
        {hasPagination && (
          <div className="flex items-center gap-0.5">
            {/* First Page */}
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => onPageChange(1)}
              className="w-8 h-8 flex items-center justify-center rounded border border-gray-250 text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors bg-white font-normal text-gray-700 shadow-sm"
              title="First page"
            >
              «
            </button>

            {/* Prev Page */}
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => onPageChange(currentPage - 1)}
              className="w-8 h-8 flex items-center justify-center rounded border border-gray-250 text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors bg-white font-normal text-gray-700 shadow-sm"
              title="Previous page"
            >
              ‹
            </button>

            {pages.map((page, index) => {
              if (page === '...') {
                return (
                  <span key={`ellipsis-${index}`} className="px-1.5 py-1 text-sm text-gray-400 select-none">
                    …
                  </span>
                );
              }
              return (
                <button
                  type="button"
                  key={page}
                  onClick={() => onPageChange(page)}
                  className={`w-8 h-8 flex items-center justify-center rounded border text-sm transition-colors font-normal shadow-sm ${
                    page === currentPage
                      ? "bg-gray-700 text-white border-gray-700 shadow-none"
                      : "border-gray-250 hover:bg-gray-100 bg-white text-gray-700"
                  }`}
                >
                  {page}
                </button>
              );
            })}

            {/* Next Page */}
            <button
              type="button"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => onPageChange(currentPage + 1)}
              className="w-8 h-8 flex items-center justify-center rounded border border-gray-250 text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors bg-white font-normal text-gray-700 shadow-sm"
              title="Next page"
            >
              ›
            </button>

            {/* Last Page */}
            <button
              type="button"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => onPageChange(totalPages)}
              className="w-8 h-8 flex items-center justify-center rounded border border-gray-250 text-sm disabled:opacity-40 hover:bg-gray-100 transition-colors bg-white font-normal text-gray-700 shadow-sm"
              title="Last page"
            >
              »
            </button>
          </div>
        )}

        {/* Pipe 1: between page buttons and rows dropdown */}
        {hasPagination && (
          <span className="text-gray-300 select-none font-light">|</span>
        )}

        {/* 2. Rows dropdown */}
        {hasPagination && (
          <div className="flex items-center gap-1.5 text-gray-500">
            <span>Rows:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded border border-gray-350 px-1.5 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-400 bg-white shadow-sm font-normal text-gray-700 cursor-pointer"
            >
              {limitOptions.map((opt) => {
                const val = opt && typeof opt === "object" ? opt.value : opt;
                const lbl = opt && typeof opt === "object" ? opt.label : opt;
                return (
                  <option key={val} value={val}>{lbl}</option>
                );
              })}
            </select>
          </div>
        )}

        {/* Pipe 2: between rows dropdown and total text */}
        {hasPagination && hasTotal && (
          <span className="text-gray-300 select-none font-light">|</span>
        )}

        {/* 3. Total records */}
        {hasTotal && (
          <span className="font-bold text-gray-600 tracking-wide uppercase">
            Total: {totalRecords} records
          </span>
        )}
      </div>
    </div>
  );
}
