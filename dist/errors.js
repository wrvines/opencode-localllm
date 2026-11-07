export function errorMessage(error, fallback = "Local LLM request failed. Try refreshing the endpoint.") {
    if (typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string")
        return error.message;
    return fallback;
}
