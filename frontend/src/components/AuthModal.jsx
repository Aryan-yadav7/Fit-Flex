import React, { useEffect, useState } from "react";
import { api } from "../api/client";
import { Modal } from "./Modal";

export function AuthModal({
  open,
  onClose,
  auth,
  initialMode = "login",
  prefillEmail = "",
  onAuthChanged,
  toast,
}) {
  const user = auth?.user;
  const smtpConfigured = auth?.smtp_configured !== false;
  const [mode, setMode] = useState(initialMode);
  const [pendingEmail, setPendingEmail] = useState(prefillEmail);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [claimLocal, setClaimLocal] = useState(true);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (user && !user.is_local_default) {
      setMode("account");
    } else {
      setMode(initialMode);
      setPendingEmail(prefillEmail);
    }
    setPassword("");
    setCode("");
  }, [open, initialMode, prefillEmail, user]);

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onClose();
      toast(`Signed in as @${res.username}`);
      await onAuthChanged();
    } catch (err) {
      if (String(err.message).toLowerCase().includes("not verified")) {
        setPendingEmail(email.trim());
        setMode("verify");
      }
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email,
          username,
          password,
          name: name.trim() || null,
          claim_local_data: auth?.can_claim_local ? claimLocal : false,
        }),
      });
      setPendingEmail(res.email);
      setMode("verify");
      toast(
        res.sent_via_smtp
          ? "Verification code sent to your email."
          : "Account pending verification. Configure email delivery in .env to receive codes."
      );
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email: pendingEmail, code: code.trim() }),
      });
      onClose();
      toast(`Email verified! Signed in as @${res.username}`);
      await onAuthChanged();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setBusy(true);
    try {
      const res = await api("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: pendingEmail }),
      });
      toast(
        res.sent_via_smtp
          ? "Verification code resent to your email!"
          : "Email delivery is not configured on the server."
      );
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      onClose();
      toast("Signed out");
      await onAuthChanged();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "account" ? "Fit&Flex Account" : "Account & Email Sign In"}
      subtitle={
        mode === "account"
          ? "Manage your signed-in profile and friend code."
          : "Sign in or register with email verification to connect with friends."
      }
      maxWidth={460}
    >
      {mode === "account" && user ? (
        <div className="stack-md">
          <div className="callout">
            <div>
              <div style={{ fontWeight: 600 }}>
                {user.display_name}{" "}
                <span className="card-meta">(@{user.username})</span>
              </div>
              <div className="card-meta">{user.email}</div>
            </div>
            <span className="badge badge-positive">Verified</span>
          </div>
          <div className="row-between" style={{ fontSize: 13 }}>
            <span className="card-meta">Your Friend Code</span>
            <span className="badge badge-accent num" style={{ fontWeight: 600 }}>
              {user.friend_code}
            </span>
          </div>
          <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
            <button
              type="button"
              className="btn"
              style={{ color: "var(--negative)" }}
              onClick={handleLogout}
              disabled={busy}
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <div className="stack-md">
          <div className="segmented" style={{ width: "fit-content" }}>
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              Create Account
            </button>
            {pendingEmail && (
              <button
                type="button"
                className={mode === "verify" ? "active" : ""}
                onClick={() => setMode("verify")}
              >
                Verify Email
              </button>
            )}
          </div>

          {mode === "login" && (
            <form onSubmit={handleLogin} className="stack-sm">
              <div className="stack-xs">
                <label className="card-meta">Email or @username</label>
                <input
                  type="text"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com or @username"
                  required
                />
              </div>
              <div className="stack-xs">
                <label className="card-meta">Password</label>
                <input
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <div className="row" style={{ justifyContent: "flex-end", marginTop: 6 }}>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? "Signing In..." : "Sign In"}
                </button>
              </div>
            </form>
          )}

          {mode === "register" && (
            <form onSubmit={handleRegister} className="stack-sm">
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="stack-xs">
                  <label className="card-meta">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    required
                  />
                </div>
                <div className="stack-xs">
                  <label className="card-meta">Username</label>
                  <input
                    type="text"
                    className="input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="aryan_lifts"
                    pattern="[a-zA-Z0-9_]{3,40}"
                    required
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="stack-xs">
                  <label className="card-meta">Display Name</label>
                  <input
                    type="text"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aryan"
                  />
                </div>
                <div className="stack-xs">
                  <label className="card-meta">Password (6+ chars)</label>
                  <input
                    type="password"
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>
              {auth?.can_claim_local && (
                <label className="row" style={{ gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={claimLocal}
                    onChange={(e) => setClaimLocal(e.target.checked)}
                  />
                  <span>Keep my current local workouts, runs &amp; profile in this account</span>
                </label>
              )}
              <div className="row" style={{ justifyContent: "flex-end", marginTop: 6 }}>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? "Sending..." : "Send Verification Email"}
                </button>
              </div>
            </form>
          )}

          {mode === "verify" && (
            <form onSubmit={handleVerify} className="stack-sm">
              <div className="callout">
                <div>
                  <div style={{ fontWeight: 600 }}>Check your inbox</div>
                  <div className="card-meta" style={{ marginTop: 2 }}>
                    {smtpConfigured
                      ? `We sent a 6-digit verification code and confirmation link to ${pendingEmail}.`
                      : "Email delivery is not configured yet on this server. Set RESEND_API_KEY or SMTP settings to receive codes."}
                  </div>
                </div>
              </div>
              <div className="stack-xs">
                <label className="card-meta">6-Digit Verification Code</label>
                <input
                  type="text"
                  className="input num"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  maxLength={10}
                  required
                />
              </div>
              <div className="row-between" style={{ marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={handleResend} disabled={busy}>
                  Resend Code
                </button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? "Verifying..." : "Verify & Activate"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </Modal>
  );
}
