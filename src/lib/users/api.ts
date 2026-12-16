import { apiRequest } from "@/lib/api/client";
import type { DirectoryUser } from "@/lib/reqres/types";
import type { UserInput } from "@/lib/validation/user";

export const USERS_QUERY_KEY = ["users"] as const;

export async function fetchUsers(signal?: AbortSignal): Promise<DirectoryUser[]> {
  const { users } = await apiRequest<{ users: DirectoryUser[] }>("/api/users", {
    signal,
  });
  return users;
}

export async function createUserRequest(input: UserInput): Promise<DirectoryUser> {
  const { user } = await apiRequest<{ user: DirectoryUser }>("/api/users", {
    method: "POST",
    body: input,
  });
  return user;
}

export async function updateUserRequest(
  id: string,
  input: UserInput,
): Promise<DirectoryUser> {
  const { user } = await apiRequest<{ user: DirectoryUser }>(
    `/api/users/${encodeURIComponent(id)}`,
    { method: "PUT", body: input },
  );
  return user;
}

export async function deleteUserRequest(id: string): Promise<void> {
  await apiRequest<{ id: string }>(`/api/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
