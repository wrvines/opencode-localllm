export function errorMessage(
  error: unknown,
  fallback = "Local LLM request failed. Try refreshing the endpoint.",
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  )
    return error.message;
  return fallback;
}
