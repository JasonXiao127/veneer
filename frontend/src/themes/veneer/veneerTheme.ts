import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

const systemSans =
  'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/**
 * Veneer's dark theme: the existing app palette mapped onto Astryx semantic
 * tokens. The app is dark-only, so values are plain rather than light/dark
 * tuples. Built by `npx astryx theme build` — edit this file, not veneer.css.
 */
export const veneerTheme = defineTheme({
  name: "veneer",
  extends: neutralTheme,
  tokens: {
    "--font-family-body": systemSans,
    "--font-family-heading": systemSans,

    "--color-background-body": "#0b0e14",
    "--color-background-surface": "#111827",
    "--color-background-card": "#111827",
    "--color-background-popover": "#111827",
    "--color-background-muted": "#0f172a",

    "--color-accent": "#3b82f6",
    "--color-accent-muted": "#1e3a8a",
    "--color-on-accent": "#ffffff",
    "--color-text-accent": "#93c5fd",
    "--color-icon-accent": "#93c5fd",

    "--color-text-primary": "#e5e7eb",
    "--color-text-secondary": "#9ca3af",
    "--color-text-disabled": "#6b7280",
    "--color-icon-primary": "#e5e7eb",
    "--color-icon-secondary": "#9ca3af",
    "--color-icon-disabled": "#6b7280",

    "--color-border": "#1f2937",
    "--color-border-emphasized": "#374151",
    "--color-overlay": "#00000099",
    "--color-overlay-hover": "#ffffff0d",
    "--color-overlay-pressed": "#ffffff1a",
    "--color-skeleton": "#1f2937",
    "--color-track": "#374151",

    "--color-info": "#3b82f6",
    "--color-info-muted": "#1e3a8a",
    "--color-on-info": "#ffffff",
    "--color-text-info": "#93c5fd",
    "--color-icon-info": "#93c5fd",
    "--color-on-info-muted": "#93c5fd",
    "--color-border-info": "#3b82f6",

    "--color-success": "#22c55e",
    "--color-success-muted": "#14532d",
    "--color-on-success": "#111111",
    "--color-text-success": "#4ade80",
    "--color-icon-success": "#4ade80",
    "--color-on-success-muted": "#4ade80",
    "--color-border-success": "#22c55e",

    "--color-warning": "#f59e0b",
    "--color-warning-muted": "#451a03",
    "--color-on-warning": "#111111",
    "--color-text-warning": "#fbbf24",
    "--color-icon-warning": "#fbbf24",
    "--color-on-warning-muted": "#fbbf24",
    "--color-border-warning": "#f59e0b",

    "--color-error": "#ef4444",
    "--color-error-muted": "#7f1d1d",
    "--color-on-error": "#ffffff",
    "--color-text-error": "#f87171",
    "--color-icon-error": "#f87171",
    "--color-on-error-muted": "#f87171",
    "--color-border-error": "#ef4444",

    "--focus-outline-color": "#93c5fd",
    "--focus-outline-width": "2px",
    "--focus-outline-offset": "2px",

    "--radius-inner": "6px",
    "--radius-element": "8px",
    "--radius-container": "12px",
  },
  adaptations: {
    rules: [
      {
        when: { pointer: "coarse" },
        value: {
          tokens: {
            "--font-family-body": systemSans,
            "--font-family-heading": systemSans,
          },
        },
      },
    ],
  },
});
