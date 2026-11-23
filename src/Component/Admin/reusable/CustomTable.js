import React, { useEffect, useMemo, useState } from "react";

const PAGE_SIZES = [10, 25, 50, 100];
// approximate rendered heights used to give the table a stable height
const HEADER_PX = 46;
const FILTER_ROW_PX = 46;
const ROW_PX = 46;

// Page numbers to show: 1 ... 4 5 [6] 7 8 ... 20
const pageWindow = (page, totalPages) => {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap" + p);
    out.push(p);
  });
  return out;
};

/** Footer with "x-y of N", rows-per-page and Prev / 1 2 3 / Next. Also used outside tables (card views). */
export const PaginationBar = ({ page, pageSize, total, onPageChange, onPageSizeChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= 0) return null;
  return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-2.5 border-t border-gray-200 bg-[#F5EFEB] text-sm text-[#292929]">
          <div className="flex items-center gap-3">
            <span>
              {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, total)} of {total}
            </span>
            <label className="flex items-center gap-1.5 text-xs text-gray-600">
              Rows
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="border border-gray-300 rounded-md px-1.5 py-1 bg-white text-xs cursor-pointer"
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs disabled:opacity-40 hover:bg-orange-50 cursor-pointer disabled:cursor-default"
            >
              Prev
            </button>
            {pageWindow(page, totalPages).map((p) =>
              typeof p === "string" ? (
                <span key={p} className="px-1 text-gray-400">...</span>
              ) : (
                <button
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`min-w-[30px] px-2 py-1 rounded-md border text-xs cursor-pointer ${
                    p === page
                      ? "bg-[#F48F0F] border-[#F48F0F] text-white font-semibold"
                      : "bg-white border-gray-300 hover:bg-orange-50"
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs disabled:opacity-40 hover:bg-orange-50 cursor-pointer disabled:cursor-default"
            >
              Next
            </button>
          </div>
        </div>
  );
};

/**
 * Pagination:
 *  - default: client-side. All `rows` are given and the table slices them itself.
 *  - server-side: pass `pagination={{ page, pageSize, total, onPageChange, onPageSizeChange }}`
 *    (page is 1-based) and give only the current page of rows.
 *  - paginate={false} turns it off.
 */
const CustomTable = ({ cols, rows, visibleCols = {}, filterRow, showFiltersRow, onToggleFilters, actionsWidth = "w-[150px]", onRowClick, pagination, paginate = true }) => {
  const [localPage, setLocalPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState(PAGE_SIZES[0]);

  const serverSide = !!pagination;
  const pageSize = serverSide ? pagination.pageSize : localPageSize;
  const total = serverSide ? pagination.total : rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(serverSide ? pagination.page : localPage, totalPages);

  // client-side: fall back to a valid page when filters shrink the data
  useEffect(() => {
    if (!serverSide && localPage > totalPages) setLocalPage(totalPages);
  }, [serverSide, localPage, totalPages]);

  const visibleRows = useMemo(
    () => (serverSide || !paginate ? rows : rows.slice((page - 1) * pageSize, page * pageSize)),
    [rows, serverSide, paginate, page, pageSize]
  );

  const goTo = (p) => {
    const next = Math.min(Math.max(1, p), totalPages);
    if (serverSide) pagination.onPageChange(next);
    else setLocalPage(next);
  };
  const changeSize = (size) => {
    if (serverSide) pagination.onPageSizeChange(size);
    else {
      setLocalPageSize(size);
      setLocalPage(1);
    }
  };

  const getVisible = (key) => visibleCols[key] ?? true;
  const visibleColKeys = cols.filter((col) => getVisible(col.key));

  return (
    <div className="border border-gray-200 rounded-xl w-full overflow-hidden">
      {/* Fixed height per page size (header + filter row + one slot per row), capped at 60% of the screen,
          so the table - and the pagination bar under it - do not jump when a page has fewer rows. */}
      <div className="overflow-auto" style={paginate ? { height: `min(60vh, ${HEADER_PX + (filterRow ? FILTER_ROW_PX : 0) + pageSize * ROW_PX}px)` } : { maxHeight: "60vh" }}>
        <table className="min-w-max w-full border-collapse table-fixed">
          {/* Sticky Header */}
          <thead className="bg-[#E1D5C9] text-[#292929] text-sm sticky top-0 z-10">
            <tr>
              {visibleColKeys.map((col, i) => (
                <th
                  key={i}
                  className="px-4 py-3 text-left whitespace-nowrap w-[200px] bg-[#E1D5C9]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.label}</span>
                    {col.filterable && onToggleFilters && (
                      <button
                        onClick={onToggleFilters}
                        className="text-[#F48F0F] hover:opacity-80 focus:outline-none text-[10px] transition-all font-semibold ml-1"
                        title="Toggle Filters"
                      >
                        {showFiltersRow ? "▲" : "▼"}
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className={`px-4 py-3 text-left whitespace-nowrap bg-[#E1D5C9] ${actionsWidth}`}>
                Actions
              </th>
            </tr>
            {filterRow && (
              <tr className="bg-[#EDE4DC] border-t border-[#E1D5C9]">
                {visibleColKeys.map((col, i) => (
                  <th key={i} className="px-4 py-2 w-[200px] bg-[#EDE4DC] font-normal">
                    {filterRow(col)}
                  </th>
                ))}
                <th className={`px-4 py-2 bg-[#EDE4DC] text-left font-normal ${actionsWidth}`}>
                  {filterRow({ key: "actions" })}
                </th>
              </tr>
            )}
          </thead>

          {/* Table Body */}
          <tbody>
            {visibleRows.map((row, rIndex) => (
              <tr
                key={rIndex}
                onClick={(e) => {
                  if (
                    e.target.closest("button") ||
                    e.target.closest("a") ||
                    e.target.closest("input") ||
                    e.target.closest("select") ||
                    e.target.closest(".icon-action")
                  ) {
                    return;
                  }
                  if (onRowClick) onRowClick(row);
                }}
                className={`${
                  rIndex % 2 === 0 ? "bg-white" : "bg-[#F5EFEB]"
                } text-[#292929] text-sm ${onRowClick ? "cursor-pointer hover:bg-orange-50/40 transition-colors" : ""}`}
              >
                {visibleColKeys.map((col, cIndex) => (
                  <td
                    key={cIndex}
                    className="px-4 py-3 whitespace-nowrap w-[200px]"
                  >
                    
                    {col.render
                      ? col.render(row[col.key], row)
                      : row[col.key]}
                  </td>
                ))}
                <td className={`px-4 py-3 whitespace-nowrap ${actionsWidth}`}>
                  <div className="flex gap-3 [&>svg]:shrink-0">
                    {row.actions || <span className="text-gray-400">—</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginate && (
        <PaginationBar
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={goTo}
          onPageSizeChange={changeSize}
        />
      )}
    </div>
  );
};

export default CustomTable;
