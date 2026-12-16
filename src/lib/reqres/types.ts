export interface SessionIdentity {
  email: string;
  firstName: string;
  lastName: string;
  reqresToken: string;
}

export interface DirectoryUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar: string | null;
  createdAt?: string;
}
