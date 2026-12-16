"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { isTheme, type Theme } from "@/lib/theme";
import { Button } from "./button";

const OPTIONS: Array<{ value: Theme; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeMenu() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="text-ink-soft"
            aria-label={`Appearance: ${theme}`}
            title="Change theme"
          />
        }
      >
        <Sun aria-hidden="true" className="pref-light:block hidden size-[18px]" />
        <Moon aria-hidden="true" className="pref-dark:block hidden size-[18px]" />
        <Monitor
          aria-hidden="true"
          className="pref-light:hidden pref-dark:hidden block size-[18px]"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 outline-hidden"
        >
          <Menu.Popup className="animate-scale-in border-border bg-background shadow-popover min-w-48 origin-[var(--transform-origin)] rounded-xl border p-1.5 outline-hidden">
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
