/** Identity data that is safe to send to the browser. */
export interface PublicUser {
  email: string;
  firstName: string;
  lastName: string;
}

/** Success body for POST /api/auth/register and POST /api/auth/login. */
export interface AuthSuccessResponse {
  user: PublicUser;
  redirectTo: string;
}

/** Success body for GET /api/auth/session. */
export interface SessionResponse {
  authenticated: true;
  user: PublicUser;
}
