/* eslint-disable @next/next/no-location-assign-relative-destination -- Full navigation clears cached admin data after session changes. */
"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LockKeyhole } from "lucide-react";
import { api } from "@/lib/api-client";
export function LoginForm({ ready }: { ready: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      await api("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: data.get("username"),
          password: data.get("password"),
        }),
      });
      window.location.assign("/admin");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Não foi possível entrar.",
      );
      setBusy(false);
    }
  }
  return (
    <main className="login-shell">
      <Link href="/" prefetch={false} className="wordmark">
        AG <span>CELL</span>
      </Link>
      <form className="login-card glass" onSubmit={login}>
        <LockKeyhole size={28} className="gold-icon" />
        <h1>Acesso à loja</h1>
        <p className="muted">Entre para gerenciar seus iPhones.</p>
        {!ready && (
          <p className="notice" role="status">
            O acesso administrativo ainda não foi configurado. Siga o guia de
            instalação no README do projeto.
          </p>
        )}
        <div className="form-field">
          <label htmlFor="username">Usuário</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            maxLength={120}
            required
            disabled={!ready || busy}
          />
        </div>
        <div className="form-field">
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={256}
            required
            disabled={!ready || busy}
          />
        </div>
        <button className="gold-button" disabled={!ready || busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
        <p role="status" className="field-error">
          {message}
        </p>
        <Link href="/" prefetch={false} className="text-button">
          Voltar ao site
        </Link>
      </form>
    </main>
  );
}
