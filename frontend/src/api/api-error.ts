export interface ApiErrorIssue {
  message: string;
  field?: string;
}

export class ApiError extends Error {
  status: number;
  issues: ApiErrorIssue[];
  fieldErrors: Record<string, string>;

  constructor(status: number, issues: ApiErrorIssue[]) {
    super(issues[0]?.message ?? `Request failed (${status})`);
    this.status = status;
    this.issues = issues;
    this.fieldErrors = {};
    for (const issue of issues) {
      if (issue.field) {
        this.fieldErrors[issue.field] = issue.message;
      }
    }
  }

  static fromResponseBody(status: number, body: unknown): ApiError {
    if (body && typeof body === "object" && Array.isArray((body as { errors?: unknown }).errors)) {
      const errors = (body as { errors: unknown[] }).errors;
      const issues: ApiErrorIssue[] = errors
        .filter(
          (issue): issue is ApiErrorIssue =>
            !!issue &&
            typeof issue === "object" &&
            typeof (issue as ApiErrorIssue).message === "string",
        )
        .map((issue) => ({ message: issue.message, field: issue.field }));

      if (issues.length > 0) {
        return new ApiError(status, issues);
      }
    }

    if (
      body &&
      typeof body === "object" &&
      typeof (body as { message?: unknown }).message === "string"
    ) {
      return new ApiError(status, [{ message: (body as { message: string }).message }]);
    }

    return new ApiError(status, [{ message: `Request failed (${status})` }]);
  }
}
