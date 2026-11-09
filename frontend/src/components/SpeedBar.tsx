import { useEffect, useRef, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HardDrive, LogOut, Turtle } from "lucide-react";
import type { ServerState } from "../types";
import { ApiError, fmtSize, fmtSpeed, qbPost } from "../lib/api";

type LimitKind = "dl" | "ul";

export function SpeedBar({ s, onLogout }: { s: ServerState; onLogout: () => void }) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<LimitKind | "alt" | null>(null);
  const [limitKind, setLimitKind] = useState<LimitKind | null>(null);
  const [limitValue, setLimitValue] = useState<number | null>(0);
  const [limitErr, setLimitErr] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function showError(msg: string) {
    setErr(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setErr(null), 4000);
  }

  function fail(e: unknown) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      window.dispatchEvent(new CustomEvent("veneer:unauthorized"));
    }
    showError(e instanceof Error ? e.message : "request failed");
  }

  async function toggleAlt() {
    if (busy) return;
    setBusy("alt");
    setErr(null);
    try {
      await qbPost("/api/qb/transfer/toggleSpeedLimitsMode", {});
      // Display follows server_state.use_alt_speed_limits on the next sync poll.
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  function openLimit(kind: LimitKind) {
    const current = kind === "dl" ? Number(s.dl_rate_limit ?? 0) : Number(s.up_rate_limit ?? 0);
    setLimitKind(kind);
    setLimitValue(Number.isFinite(current) ? current : 0);
    setLimitErr(null);
  }

  function closeLimit() {
    setLimitKind(null);
    setLimitErr(null);
  }

  async function applyLimit() {
    if (!limitKind) return;
    const value = limitValue;
    if (value === null || !Number.isInteger(value) || value < 0) {
      setLimitErr("Enter a non-negative integer (bytes/s); 0 = unlimited.");
      return;
    }
    setBusy(limitKind);
    setLimitErr(null);
    try {
      await qbPost(
        limitKind === "dl" ? "/api/qb/transfer/setDownloadLimit" : "/api/qb/transfer/setUploadLimit",
        { limit: String(value) },
      );
      // New caps arrive via server_state on the next sync poll.
      closeLimit();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        window.dispatchEvent(new CustomEvent("veneer:unauthorized"));
      }
      setLimitErr(e instanceof Error ? e.message : "request failed");
    } finally {
      setBusy(null);
    }
  }

  const status = String(s.connection_status ?? "unknown");
  const statusVariant =
    status === "connected" ? "success" : status === "disconnected" ? "error" : "warning";
  const dlCap = Number(s.dl_rate_limit ?? 0);
  const upCap = Number(s.up_rate_limit ?? 0);

  return (
    <>
      <HStack
        as="header"
        gap={3}
        vAlign="center"
        wrap="wrap"
        hAlign="between"
        style={styles.bar}
      >
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Text type="label" weight="bold" style={styles.brand}>Veneer</Text>
          <Button
            variant="ghost"
            size="sm"
            label={`Download speed ${fmtSpeed(s.dl_info_speed)}${dlCap > 0 ? `, capped at ${fmtSpeed(dlCap)}` : ""}`}
            tooltip={dlCap > 0 ? `Download ${fmtSpeed(s.dl_info_speed)} — cap ${fmtSpeed(dlCap)}. Click to set the global limit.` : `Download ${fmtSpeed(s.dl_info_speed)}. Click to set the global limit.`}
            icon={<Icon icon="arrowDown" />}
            onClick={() => openLimit("dl")}
            isDisabled={busy !== null}
          >
            <span style={styles.nums}>
              {fmtSpeed(s.dl_info_speed)}
              {dlCap > 0 ? ` / ${fmtSpeed(dlCap)}` : ""}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            label={`Upload speed ${fmtSpeed(s.up_info_speed)}${upCap > 0 ? `, capped at ${fmtSpeed(upCap)}` : ""}`}
            tooltip={upCap > 0 ? `Upload ${fmtSpeed(s.up_info_speed)} — cap ${fmtSpeed(upCap)}. Click to set the global limit.` : `Upload ${fmtSpeed(s.up_info_speed)}. Click to set the global limit.`}
            icon={<Icon icon="arrowUp" />}
            onClick={() => openLimit("ul")}
            isDisabled={busy !== null}
          >
            <span style={styles.nums}>
              {fmtSpeed(s.up_info_speed)}
              {upCap > 0 ? ` / ${fmtSpeed(upCap)}` : ""}
            </span>
          </Button>
          <HStack gap={1} vAlign="center" style={styles.stat}>
            <Icon icon={HardDrive} size="sm" color="secondary" />
            <Text type="supporting" hasTabularNumbers>{fmtSize(Number(s.free_space_on_disk ?? 0))}</Text>
          </HStack>
          <HStack gap={1} vAlign="center" style={styles.stat}>
            <StatusDot variant={statusVariant} label="Connection status" />
            <Text type="supporting" style={{ textTransform: "capitalize" }}>{status}</Text>
          </HStack>
          <Button
            variant="secondary"
            size="sm"
            label={s.use_alt_speed_limits ? "ALT on" : "ALT off"}
            tooltip={s.use_alt_speed_limits ? "Alternative speed limits are on. Click to turn them off." : "Alternative speed limits are off. Click to turn them on."}
            icon={<Icon icon={Turtle} />}
            onClick={() => void toggleAlt()}
            isLoading={busy === "alt"}
            style={s.use_alt_speed_limits ? styles.altOn : undefined}
          />
          {err ? (
            <Text type="supporting" style={styles.error}>{err}</Text>
          ) : null}
        </HStack>
        <Button
          variant="ghost"
          size="sm"
          label="Logout"
          icon={<Icon icon={LogOut} />}
          onClick={onLogout}
          style={{ marginInlineStart: "auto" }}
        />
      </HStack>
      <Dialog
        isOpen={limitKind !== null}
        onOpenChange={(open) => { if (!open) closeLimit(); }}
        purpose="form"
        width={380}
      >
        <VStack gap={3}>
          <DialogHeader
            title={limitKind === "dl" ? "Download limit" : "Upload limit"}
            subtitle="Set a global cap in bytes per second. 0 means unlimited."
            onOpenChange={(open) => { if (!open) closeLimit(); }}
          />
          <NumberInput
            label="Bytes per second"
            value={limitValue}
            onChange={setLimitValue}
            min={0}
            step={1024}
            isIntegerOnly
            units="B/s"
            hasAutoFocus
            width="100%"
          />
          {limitErr ? <Banner status="error" title={limitErr} role="alert" /> : null}
          <HStack gap={2} hAlign="end">
            <Button variant="secondary" label="Cancel" onClick={closeLimit} />
            <Button
              variant="primary"
              label="Apply limit"
              isLoading={busy === limitKind}
              onClick={() => void applyLimit()}
            />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    position: "sticky",
    top: 0,
    zIndex: 5,
    background: "var(--color-background-surface, #111827)",
    color: "var(--color-text-primary, #e5e7eb)",
    borderBottom: "1px solid var(--color-border, #1f2937)",
    padding: "8px 16px",
  },
  brand: { fontSize: 15, letterSpacing: 0.2, marginInlineEnd: 4 },
  nums: { fontVariantNumeric: "tabular-nums" },
  stat: { paddingInline: 4, color: "var(--color-text-secondary, #9ca3af)" },
  altOn: { background: "#7c3aed", border: "1px solid #7c3aed", color: "#fff" },
  error: { color: "var(--color-text-error, #f87171)" },
};
