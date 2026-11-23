import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/**
 * State for a server-paginated list.
 *   const paging = useServerPagination([search, filter]);   // deps = anything that should go back to page 1
 *   params: { offset: paging.offset, limit: paging.pageSize }
 *   after fetch: paging.setTotal(Number(res.headers["x-total-count"]))
 *   <CustomTable pagination={paging.props} ... />
 *   after add/update/delete: paging.reload()   // refetch the current page
 */
export default function useServerPagination(resetDeps = [], initialPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Back to page 1 when the search/filters change (skip the first render)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, resetDeps);

  // If rows were deleted and the current page no longer exists, step back
  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    if (page > lastPage) setPage(lastPage);
  }, [total, pageSize, page]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const props = useMemo(
    () => ({
      page,
      pageSize,
      total,
      onPageChange: setPage,
      onPageSizeChange: (n) => {
        setPageSize(n);
        setPage(1);
      },
    }),
    [page, pageSize, total]
  );

  return {
    page,
    pageSize,
    total,
    setTotal,
    offset: (page - 1) * pageSize,
    // put this in the fetch effect's dependency list
    fetchKey: `${page}:${pageSize}:${reloadKey}`,
    reload,
    props,
  };
}

// Reads the list total sent by the backend in the X-Total-Count header; falls back to the row count.
export const totalFromResponse = (response, fallback = 0) => {
  const header = Number(response?.headers?.["x-total-count"]);
  return Number.isFinite(header) && header >= 0 && response?.headers?.["x-total-count"] != null ? header : fallback;
};
