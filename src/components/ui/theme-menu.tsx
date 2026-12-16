"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { isTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const OPTIONS: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Compact appearance switcher: light, dark, or follow the operating system. */
export function ThemeMenu({ className }: { className?: string }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const ActiveIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn("text-ink-soft", className)}
            aria-label={`Appearance: ${theme}`}
            title="Change theme"
          />
        }
      >
        <ActiveIcon aria-hidden="true" className="size-[18px]" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 outline-hidden"
        >
          <Menu.Popup className="animate-scale-in border-border bg-background min-w-48 origin-[var(--transform-origin)] rounded-xl border p-1.5 shadow-[0_12px_32px_-8px_rgba(16,17,18,0.2),0_2px_6px_rgba(16,17,18,0.06)] outline-hidden">
            <Menu.RadioGroup
              value={theme}
              onValueChange={(value) => {
                if (isTheme(value)) setTheme(value);
              }}
            >
              <Menu.GroupLabel className="eyebrow px-2.5 pt-1.5 pb-1">
                Appearance
              </Menu.GroupLabel>
              {OPTIONS.map(({ value, label, icon: Icon }) => (
                <Menu.RadioItem
                  key={value}
                  value={value}
                  closeOnClick
                  className="text-ink-soft data-highlighted:bg-surface-strong data-highlighted:text-foreground data-checked:text-foreground relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 outline-none select-none"
                >
                  <Icon aria-hidden="true" className="text-ink-muted size-4" />
                  <span>{label}</span>
                  <Menu.RadioItemIndicator className="text-accent ml-auto">
                    <Check aria-hidden="true" className="size-3.5" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="bg-border my-1.5 h-px" />
            <p className="text-ink-muted px-2.5 pt-0.5 pb-1 text-[11px] leading-4">
              Showing {resolvedTheme}. Saved on this device.
            </p>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
