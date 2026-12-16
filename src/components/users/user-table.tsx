"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Tooltip } from "@base-ui/react/tooltip";
import { TooltipIconButton } from "@/components/ui/tooltip-icon-button";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  displayName,
  type DirectoryEntry,
  type LocalChange,
} from "@/lib/users/directory";

interface UserTableProps {
  users: DirectoryEntry[];
  currentUserEmail: string;
  onEdit: (user: DirectoryEntry) => void;
  onDelete: (user: DirectoryEntry) => void;
}

const CHANGE_BADGES: Record<LocalChange, { label: string; className: string }> = {
  created: { label: "New", className: "bg-success-soft text-success" },
  updated: { label: "Edited", className: "bg-warning-soft text-warning" },
};

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] leading-none font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

export function UserTable({
  users,
  currentUserEmail,
  onEdit,
  onDelete,
}: UserTableProps) {
  const self = currentUserEmail.toLowerCase();

  return (
    <Tooltip.Provider>
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Users, six per page</caption>
        <thead className="bg-surface">
          <tr className="border-border border-b">
            <th scope="col" className="eyebrow px-4 py-2.5 font-medium sm:px-5">
              Name
            </th>
            <th
              scope="col"
              className="eyebrow hidden px-4 py-2.5 font-medium md:table-cell"
            >
              Email
            </th>
            <th scope="col" className="w-28 px-4 py-2.5 sm:px-5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const name = displayName(user);
            const isSelf = user.email.toLowerCase() === self;
            const badge = user.change ? CHANGE_BADGES[user.change] : null;
            return (
              <tr
                key={user.id}
                className="border-border hover:bg-surface/70 border-b transition-colors duration-150 last:border-b-0"
              >
                <td className="px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      id={user.id}
                      firstName={user.firstName}
                      lastName={user.lastName}
                      email={user.email}
                      src={user.avatar}
                    />
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-foreground truncate text-sm font-medium">
                          {name}
                        </span>
                        {isSelf ? (
                          <Badge
                            label="You"
                            className="bg-accent-soft text-accent-soft-foreground"
                          />
                        ) : null}
                        {badge ? <Badge {...badge} /> : null}
                      </div>
                      <span className="text-ink-muted block truncate text-[13px] leading-5 md:hidden">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="text-ink-soft hidden truncate px-4 py-3 text-sm md:table-cell">
                  {user.email}
                </td>
                <td className="px-4 py-3 sm:px-5">
                  <div className="flex items-center justify-end gap-1">
                    <TooltipIconButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${name}`}
                      tooltip="Edit"
                      onClick={() => onEdit(user)}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </TooltipIconButton>
                    <TooltipIconButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label={
                        isSelf ? "You can't remove your own account" : `Remove ${name}`
                      }
                      tooltip={isSelf ? "You can't remove your own account" : "Remove"}
                      unavailable={isSelf}
                      onClick={() => onDelete(user)}
                      className="hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </TooltipIconButton>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Tooltip.Provider>
  );
}
