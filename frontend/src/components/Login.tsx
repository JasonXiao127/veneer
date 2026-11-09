import { useEffect, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { apiFetch } from "../lib/api";

export function Login({ notice, onDone }: { notice?: string | null; onDone: (info: { webapiVersion: string; isV5: boolean }) => void }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Probing: don't flash the form while checking for a preserved session.
  const [probing, setProbing] = useState(true);

  // A preserved cookie+session (e.g. after an IP ban lifts) is still valid —
  // re-enter without asking for credentials again. Deps intentionally empty:
  // the parent passes an inline callback that changes every render.
  useEffect(() => {
    let alive = true;
    apiFetch<{ loggedIn: boolean; webapiVersion: string; isV5: boolean }>("/api/session/status")
      .then((s) => {
        if (alive && s.loggedIn) onDone(s);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setProbing(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await apiFetch<{ webapiVersion: string; isV5: boolean }>("/api/session/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      onDone(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  if (probing) {
    return (
      <div style={styles.wrap}>
        <Spinner size="lg" label="Checking session…" />
      </div>
    );
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.cardWrap}>
        <Card width="100%" padding={6} elevation="low">
          <form onSubmit={submit} style={styles.form}>
            <VStack gap={1}>
              <div style={styles.brandRow}>
                <span style={styles.logo} aria-hidden="true">V</span>
                <Heading level={1} style={{ fontSize: 22, lineHeight: 1.2 }}>Veneer</Heading>
              </div>
              <Text type="supporting">Log in with your qBittorrent credentials</Text>
            </VStack>
            {notice ? <Banner status="warning" title={notice} role="status" /> : null}
            <TextInput
              label="Username"
              value={username}
              onChange={setUsername}
              autoComplete="username"
              hasAutoFocus
            />
            <TextInput
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
            />
            {err ? <Banner status="error" title={err} role="alert" /> : null}
            <Button
              type="submit"
              variant="primary"
              label="Log in"
              isLoading={busy}
              width="100%"
            />
          </form>
        </Card>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    padding: 16,
    color: "var(--color-text-primary, #e5e7eb)",
    background:
      "radial-gradient(1000px 560px at 50% -12%, rgba(59,130,246,0.16), transparent 62%), var(--color-background-body, #0b0e14)",
  },
  cardWrap: { width: "100%", maxWidth: 360 },
  form: { display: "flex", flexDirection: "column", gap: 14 },
  brandRow: { display: "flex", alignItems: "center", gap: 10, marginBottom: 2 },
  logo: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 34,
    height: 34,
    borderRadius: 9,
    background: "linear-gradient(135deg, #3b82f6, #7c3aed)",
    color: "#fff",
    fontSize: 18,
    fontWeight: 700,
    flexShrink: 0,
  },
};
