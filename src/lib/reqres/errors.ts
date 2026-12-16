export type ReqResErrorCode =
  | "invalid_credentials"
  | "registration_rejected"
  | "not_found"
  | "upstream_rejected"
  | "upstream_unavailable"
  | "upstream_error";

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

export class ReqResTransportError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ReqResTransportError";
  }
}
