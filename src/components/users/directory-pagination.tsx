"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { pageWindow } from "@/lib/users/directory";

interface DirectoryPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function DirectoryPagination({
  page,
  totalPages,
  onPageChange,
}: DirectoryPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </Button>
      <ul className="flex items-center gap-1">
        {pageWindow(page, totalPages).map((item, index) =>
          item === "gap" ? (
            <li
              key={`gap-${index}`}
              aria-hidden="true"
              className="text-ink-faint w-6 text-center text-[13px]"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPageChange(item)}
                className={cn(
                  "tnum focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none",
                  item === page
                    ? "bg-primary text-primary-foreground"
                    : "text-ink-soft hover:bg-surface-strong hover:text-foreground",
                )}
              >
                {item}
              </button>
            </li>
          ),
        )}
      </ul>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </Button>
    </nav>
  );
}
