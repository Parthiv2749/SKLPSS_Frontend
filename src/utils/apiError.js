// FastAPI "detail" can be a string, a list of validation errors, or an object (e.g. 409 duplicate).
export const apiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const detail = error?.response?.data?.detail;
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg || JSON.stringify(d)).join("; ");
  if (typeof detail === "object") return detail.message || fallback;
  return fallback;
};
