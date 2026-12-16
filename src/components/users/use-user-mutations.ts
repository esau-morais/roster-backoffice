"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DirectoryUser } from "@/lib/reqres/types";
import {
  createUserRequest,
  deleteUserRequest,
  updateUserRequest,
  USERS_QUERY_KEY,
} from "@/lib/users/api";
import {
  withCreatedUser,
  withoutUser,
  withUpdatedUser,
  type DirectoryEntry,
} from "@/lib/users/directory";
import type { UserInput } from "@/lib/validation/user";

function useDirectoryCache() {
  const queryClient = useQueryClient();
  return (update: (users: DirectoryEntry[]) => DirectoryEntry[]) =>
    queryClient.setQueryData<DirectoryEntry[]>(USERS_QUERY_KEY, (users = []) =>
      update(users),
    );
}

export function useCreateUser() {
  const updateCache = useDirectoryCache();
  return useMutation({
    mutationFn: (input: UserInput) => createUserRequest(input),
    onSuccess: (user: DirectoryUser) =>
      updateCache((users) => withCreatedUser(users, user)),
  });
}

export function useUpdateUser() {
  const updateCache = useDirectoryCache();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UserInput }) =>
      updateUserRequest(id, input),
    onSuccess: (user: DirectoryUser) =>
      updateCache((users) => withUpdatedUser(users, user)),
  });
}

export function useDeleteUser() {
  const updateCache = useDirectoryCache();
  return useMutation({
    mutationFn: (id: string) => deleteUserRequest(id).then(() => id),
    onSuccess: (id: string) => updateCache((users) => withoutUser(users, id)),
  });
}
