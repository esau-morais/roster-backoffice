export interface PublicUser {
  email: string;
  firstName: string;
  lastName: string;
}

export interface AuthSuccessResponse {
  user: PublicUser;
  redirectTo: string;
}

export interface SessionResponse {
  authenticated: true;
  user: PublicUser;
}
