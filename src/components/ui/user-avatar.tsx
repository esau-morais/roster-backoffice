"use client";

import Image from "next/image";
import { useState } from "react";
import { avatarTintFor, cn, initials } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-7 text-[10px]", px: 28 },
  md: { box: "size-9 text-xs", px: 36 },
  lg: { box: "size-12 text-sm", px: 48 },
} as const;

/** Six deterministic tint pairs; the avatar falls back to initials on failure. */
const TINTS = [
  "bg-[#e8f1ff] text-[#0a4fc4] dark:bg-[#13233d] dark:text-[#a5c8ff]",
  "bg-[#eaf7ef] text-[#0b6b3a] dark:bg-[#0d2a1e] dark:text-[#6ee7a8]",
  "bg-[#fff2e0] text-[#9a4a06] dark:bg-[#2e1f0b] dark:text-[#f7c27a]",
  "bg-[#f3ecff] text-[#5b2ea6] dark:bg-[#231a3a] dark:text-[#c9b0ff]",
  "bg-[#fdecef] text-[#a02445] dark:bg-[#33141d] dark:text-[#ffa3b8]",
  "bg-[#e7f6f8] text-[#0b6470] dark:bg-[#0c2529] dark:text-[#7fd8e6]",
] as const;

export type AvatarSize = keyof typeof SIZES;

export interface UserAvatarProps {
  id: string | number;
  firstName: string;
  lastName: string;
  email?: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

export function UserAvatar({
  id,
  firstName,
  lastName,
  email = "",
  src,
  size = "md",
  className,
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
          className,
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
        className,
      )}
    >
      {initials(firstName, lastName, email)}
    </span>
  );
}
