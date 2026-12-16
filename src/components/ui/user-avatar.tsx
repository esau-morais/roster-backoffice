"use client";

import Image from "next/image";
import { useState } from "react";
import { avatarTintFor, cn, initials } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-7 text-[10px]", px: 28 },
  md: { box: "size-9 text-xs", px: 36 },
} as const;

const TINTS = [
  "bg-avatar-1 text-avatar-1-foreground",
  "bg-avatar-2 text-avatar-2-foreground",
  "bg-avatar-3 text-avatar-3-foreground",
  "bg-avatar-4 text-avatar-4-foreground",
  "bg-avatar-5 text-avatar-5-foreground",
  "bg-avatar-6 text-avatar-6-foreground",
] as const;

interface UserAvatarProps {
  id: string | number;
  firstName: string;
  lastName: string;
  email?: string;
  src?: string | null;
  size?: keyof typeof SIZES;
}

export function UserAvatar({
  id,
  firstName,
  lastName,
  email = "",
  src,
  size = "md",
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const spec = SIZES[size];
  const imageSrc = src && failedSrc !== src ? src : null;

  if (imageSrc) {
    return (
      <span
        className={cn(
          "bg-surface-strong ring-border relative inline-flex shrink-0 overflow-hidden rounded-full ring-1",
          spec.box,
        )}
      >
        <Image
          src={imageSrc}
          alt=""
          width={spec.px}
          height={spec.px}
          unoptimized
          loading="lazy"
          onError={() => setFailedSrc(imageSrc)}
          className="size-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[-0.02em] ring-1 ring-black/[0.04] select-none ring-inset dark:ring-white/[0.08]",
        spec.box,
        TINTS[avatarTintFor(id)] ?? TINTS[0],
      )}
    >
      {initials(firstName, lastName, email)}
    </span>
  );
}
