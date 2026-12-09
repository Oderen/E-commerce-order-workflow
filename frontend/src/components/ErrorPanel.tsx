import type { ApiError } from "../api/api-error.js";

interface ErrorPanelProps {
  error: ApiError | null;
  onRetry?: () => void;
}

export function ErrorPanel({ error, onRetry }: ErrorPanelProps) {
  if (!error) {
    return null;
  }

  const messages = error.issues.filter((issue) => !issue.field).map((issue) => issue.message);
  const displayMessages = messages.length > 0 ? messages : [error.message];

  return (
    <div className="error-panel" aria-live="polite">
      {displayMessages.map((message, index) => (
        <p key={index} className="error-text">
          {message}
        </p>
      ))}
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
