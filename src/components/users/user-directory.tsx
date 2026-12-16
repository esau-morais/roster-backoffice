"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RotateCcw, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { FormErrorBanner } from "@/components/auth/form-error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DirectoryUser } from "@/lib/reqres/types";
import {
  createUserRequest,
  deleteUserRequest,
  fetchUsers,
  updateUserRequest,
  USERS_QUERY_KEY,
} from "@/lib/users/api";
import {
  displayName,
  paginate,
  parsePageParam,
  searchUsers,
  withCreatedUser,
  withoutUser,
  withUpdatedUser,
  type DirectoryEntry,
} from "@/lib/users/directory";
import { pluralize } from "@/lib/utils";
import type { UserInput } from "@/lib/validation/user";
import { DeleteUserDialog } from "./delete-user-dialog";
import { DirectoryPagination } from "./directory-pagination";
import { DirectoryTableSkeleton } from "./directory-skeleton";
import { UserFormDialog, type UserFormTarget } from "./user-form-dialog";
import { UserTable } from "./user-table";

interface UserDirectoryProps {
  initialUsers: DirectoryUser[] | null;
  currentUserEmail: string;
}

function writeUrl(update: (params: URLSearchParams) => void, mode: "push" | "replace") {
  const params = new URLSearchParams(window.location.search);
  update(params);
  const search = params.toString();
  const url = search ? `?${search}` : window.location.pathname;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

export function UserDirectory({ initialUsers, currentUserEmail }: UserDirectoryProps) {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const requestedPage = parsePageParam(searchParams.get("page"));
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const deferredSearch = useDeferredValue(search);
  const [removedCount, setRemovedCount] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [formTarget, setFormTarget] = useState<UserFormTarget>({ mode: "create" });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DirectoryEntry | null>(null);

  const usersQuery = useQuery<DirectoryEntry[]>({
    queryKey: USERS_QUERY_KEY,
    queryFn: ({ signal }) => fetchUsers(signal),
    initialData: initialUsers ?? undefined,
  });
  const setUsers = (update: (users: DirectoryEntry[]) => DirectoryEntry[]) =>
    queryClient.setQueryData<DirectoryEntry[]>(USERS_QUERY_KEY, (users = []) =>
      update(users),
    );
  const createUser = useMutation({
    mutationFn: createUserRequest,
    onSuccess: (user) => setUsers((users) => withCreatedUser(users, user)),
  });
  const updateUser = useMutation({
    mutationFn: ({ id, input }: { id: string; input: UserInput }) =>
      updateUserRequest(id, input),
    onSuccess: (user) => setUsers((users) => withUpdatedUser(users, user)),
  });
  const deleteUser = useMutation({
    mutationFn: deleteUserRequest,
    onSuccess: (_, id) => setUsers((users) => withoutUser(users, id)),
  });

  const users = usersQuery.data ?? [];
  const query = deferredSearch.trim();
  const matches = searchUsers(users, query);
  const slice = paginate(matches, requestedPage);
  const changedCount = users.filter((user) => user.change).length + removedCount;
  const searching = query.length > 0;

  const goToPage = (page: number) => {
    writeUrl((params) => {
      if (page <= 1) params.delete("page");
      else params.set("page", String(page));
    }, "push");
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    writeUrl((params) => {
      params.delete("page");
      if (value.trim()) params.set("q", value);
      else params.delete("q");
    }, "replace");
  };

  const openCreate = () => {
    setFormTarget({ mode: "create" });
    setFormOpen(true);
  };

  const openEdit = (user: DirectoryEntry) => {
    setFormTarget({ mode: "edit", user });
    setFormOpen(true);
  };

  const openDelete = (user: DirectoryEntry) => {
    setDeleteTarget(user);
    setDeleteOpen(true);
  };

  const submitForm = async (input: UserInput) => {
    if (formTarget.mode === "edit") {
      const user = await updateUser.mutateAsync({ id: formTarget.user.id, input });
      toast.success("Changes saved", {
        description: `${displayName(user)} is up to date.`,
      });
    } else {
      const user = await createUser.mutateAsync(input);
      setSearch("");
      writeUrl((params) => {
        params.delete("q");
        params.delete("page");
      }, "push");
      toast.success("User added", {
        description: `${displayName(user)} is now in the directory.`,
      });
    }
    setFormOpen(false);
  };

  const confirmDelete = async (user: DirectoryEntry) => {
    await deleteUser.mutateAsync(user.id);
    if (user.change !== "created") setRemovedCount((count) => count + 1);
    setDeleteOpen(false);
    toast.success("User removed", { description: `${displayName(user)} was removed.` });
  };

  const discardChanges = async () => {
    setRemovedCount(0);
    await queryClient.resetQueries({ queryKey: USERS_QUERY_KEY });
    toast.success("Changes discarded", {
      description: "The directory matches ReqRes again.",
    });
  };

  const summary = searching
    ? `${slice.total} ${pluralize(slice.total, "match", "matches")} for "${query}"`
    : `${slice.total} ${pluralize(slice.total, "user")}`;

  return (
    <section
      aria-labelledby="directory-heading"
      className="border-border bg-background overflow-hidden rounded-2xl border shadow-[0_1px_2px_rgba(16,17,18,0.04)]"
    >
      <div className="border-border flex flex-col gap-4 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h2
            id="directory-heading"
            className="text-foreground text-[17px] leading-6 font-semibold tracking-[-0.015em]"
          >
            User directory
          </h2>
          <p
            className="text-ink-muted tnum mt-0.5 truncate text-[13px] leading-5"
            aria-live="polite"
          >
            {usersQuery.isPending ? "Loading users…" : summary}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
            <Search
              aria-hidden="true"
              className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              type="search"
              aria-label="Search users"
              placeholder="Search name or email"
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              className="h-10 pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {search ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => changeSearch("")}
                className="text-ink-muted hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
          <Button onClick={openCreate} className="shrink-0 gap-1.5">
            <Plus aria-hidden="true" className="size-4" />
            <span>Add user</span>
          </Button>
        </div>
      </div>

      {changedCount > 0 ? (
        <div className="border-border bg-accent-soft text-accent-soft-foreground flex flex-col gap-2 border-b px-4 py-3 text-[13px] leading-5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p>
            <span className="font-semibold">
              {changedCount} local {pluralize(changedCount, "change")}.
            </span>{" "}
            ReqRes doesn&apos;t store writes, so reloading the page discards them.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={discardChanges}
            className="text-accent-soft-foreground -ml-2 gap-1.5 self-start sm:ml-0 sm:self-auto"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Discard changes
          </Button>
        </div>
      ) : null}

      {usersQuery.isPending ? (
        <DirectoryTableSkeleton />
      ) : usersQuery.isError && users.length === 0 ? (
        <div className="grid gap-4 p-5">
          <FormErrorBanner message={usersQuery.error.message} />
          <Button
            variant="secondary"
            className="justify-self-start"
            onClick={() => usersQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : slice.items.length === 0 ? (
        <EmptyState
          searching={searching}
          query={query}
          onClear={() => changeSearch("")}
          onCreate={openCreate}
        />
      ) : (
        <UserTable
          users={slice.items}
          currentUserEmail={currentUserEmail}
          onEdit={openEdit}
          onDelete={openDelete}
        />
      )}

      {slice.total > 0 ? (
        <div className="border-border flex flex-col items-center gap-3 border-t px-4 py-3 sm:flex-row sm:justify-between sm:px-5">
          <p className="text-ink-muted tnum text-[13px] leading-5">
            Showing <span className="text-foreground font-medium">{slice.from}</span>–
            <span className="text-foreground font-medium">{slice.to}</span> of{" "}
            <span className="text-foreground font-medium">{slice.total}</span>
          </p>
          <DirectoryPagination
            page={slice.page}
            totalPages={slice.totalPages}
            onPageChange={goToPage}
          />
        </div>
      ) : null}

      <UserFormDialog
        open={formOpen}
        target={formTarget}
        users={users}
        onOpenChange={setFormOpen}
        onSubmit={submitForm}
      />
      <DeleteUserDialog
        open={deleteOpen}
        user={deleteTarget}
        onOpenChange={setDeleteOpen}
        onConfirm={confirmDelete}
      />
    </section>
  );
}

interface EmptyStateProps {
  searching: boolean;
  query: string;
  onClear: () => void;
  onCreate: () => void;
}

function EmptyState({ searching, query, onClear, onCreate }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="bg-surface-strong text-ink-muted inline-flex size-11 items-center justify-center rounded-full">
        <Search aria-hidden="true" className="size-5" />
      </span>
      <p className="text-foreground mt-4 text-[15px] font-semibold">
        {searching ? "No users match your search" : "The directory is empty"}
      </p>
      <p className="text-ink-soft mt-1 max-w-sm text-sm leading-6 break-words">
        {searching
          ? `Nothing found for "${query}". Try a different name or email.`
          : "Add the first user to get started."}
      </p>
      <Button
        variant="secondary"
        size="sm"
        className="mt-5"
        onClick={searching ? onClear : onCreate}
      >
        {searching ? "Clear search" : "Add user"}
      </Button>
    </div>
  );
}
