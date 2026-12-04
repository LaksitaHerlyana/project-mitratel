"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { getToken, saveAuth } from "@/lib/auth";
import type { LoginResponse } from "@/lib/types";
import "../mkt-prototype.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    if (getToken()) router.replace("/");
  }, [router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post<LoginResponse>("/auth/login", { email, password });
      saveAuth(res.accessToken, res.user);
      router.replace("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="theme-shell dark min-h-screen">
      <div className="proto login">
        <form className="card glass lcard" onSubmit={submit}>
          <div className="lbrand">
            <i />
            <div>
              <b>Monitoring Order</b>
              <small>Telkomsel – Mitratel</small>
            </div>
          </div>

          <h1>Masuk</h1>
          <p className="sub">Masuk dengan akun yang terdaftar.</p>

          {error && (
            <div className="alert err" role="alert">
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6M12 16.5h.01" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <label htmlFor="em">Email</label>
          <input
            id="em"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="pw">Kata sandi</label>
          <input
            id="pw"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button className="btn p" type="submit" disabled={loading}>
            {loading ? "Memproses…" : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}