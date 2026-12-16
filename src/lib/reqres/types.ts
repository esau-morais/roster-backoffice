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

export interface ReqResUser {
  id: number | string;
  email: string;
  first_name: string;
  last_name: string;
  avatar?: string | null;
}

export interface ReqResListResponse {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  data: ReqResUser[];
}

export interface ReqResAuthResponse {
  id?: number;
  token?: string;
}

export interface ReqResMutationResponse {
  id?: string | number;
  email?: string;
  first_name?: string;
  last_name?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
}

export type UpdateUserInput = CreateUserInput;
