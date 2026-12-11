// Local preview model. No transport, timers, storage or trust claims.
export function reviewProgress(values) {
  if (!Array.isArray(values) || !values.length || values.some(value => typeof value !== "boolean")) {
    throw new TypeError("Expected nonempty boolean review states");
  }
  const done = values.filter(Boolean).length;
  return { done, total: values.length, percent: Math.round(100 * done / values.length) };
}
