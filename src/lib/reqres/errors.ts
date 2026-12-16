export type ReqResErrorCode =
  | "invalid_credentials"
  | "registration_rejected"
  | "not_found"
  | "upstream_rejected"
  | "upstream_unavailable"
  | "upstream_error";

/**
 * Error surfaced by the ReqRes service layer. `status` is the HTTP status the
 * Roster API should answer with; `upstreamStatus` keeps what ReqRes returned.
 */
export class ReqResError extends Error {
  readonly code: ReqResErrorCode;
  readonly status: number;
  readonly upstreamStatus?: number;
  readonly upstreamError?: string;

  constructor(options: {
    code: ReqResErrorCode;
    status: number;
    message: string;
    upstreamStatus?: number;
    upstreamError?: string;
  }) {
    super(options.message);
    this.name = "ReqResError";
    this.code = options.code;
    this.status = options.status;
    this.upstreamStatus = options.upstreamStatus;
    this.upstreamError = options.upstreamError;
  }
}

/** Thrown by the HTTP client when fetch fails, times out, or the body is unreadable. */
export class ReqResTransportError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ReqResTransportError";
  }
}
