"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { getToken, saveAuth } from "@/lib/auth";
import type { LoginResponse, Role } from "@/lib/types";
import "../mkt-prototype.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

  /* Masuk sementara tanpa backend untuk preview & pengembangan UI frontend */
  function enterPreviewMode(role: Role = "SUPERADMIN") {
    saveAuth("preview-offline-token", {
      id: 1,
      fullName: role === "SUPERADMIN" ? "Super Admin (Preview)" : "User (Preview)",
      email: "superadmin@mitratel.com",
      role,
    });
    router.replace("/");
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
            placeholder="superadmin@mitratel.com"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="flex items-center justify-between">
            <label htmlFor="pw">Kata sandi</label>
            <button
              type="button"
              onClick={() => {
                setEmail("superadmin@mitratel.com");
                setPassword("superadmin123");
              }}
              className="text-xs opacity-70 hover:opacity-100 underline cursor-pointer"
            >
              Isi akun default
            </button>
          </div>

          <div className="relative">
            <input
              id="pw"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••••••"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 cursor-pointer"
            >
              {showPassword ? (
                <svg className="i" viewBox="0 0 24 24" width="18" height="18">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg className="i" viewBox="0 0 24 24" width="18" height="18">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          <button className="btn p" type="submit" disabled={loading}>
            {loading ? "Memproses…" : "Masuk"}
          </button>

          <div className="mt-4 pt-4 border-t border-white/10 text-center">
            <p className="text-xs opacity-60 mb-2">
              Backend belum aktif? Masuk sementara untuk cek tampilan:
            </p>
            <button
              type="button"
              onClick={() => enterPreviewMode("SUPERADMIN")}
              className="btn w-full text-xs"
            >
              Masuk Mode Preview (Offline)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}