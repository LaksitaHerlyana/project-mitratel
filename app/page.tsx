"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { api, ApiError, qs } from "@/lib/api";
import { canWrite, getUser } from "@/lib/auth";
import { enumLabels } from "@/lib/labels";
import { MKT_COLS, MKT_KEY, toPayload, toRow, type Row } from "@/lib/mapping";
import type { Paged, SiteData } from "@/lib/types";
import "./mkt-prototype.css";

const SZ = 8;
const WARN_PATH = "M12 3l10 18H2L12 3zM12 10v5M12 18h.01";

const isMom = (r: Row) => (r.v["MKT"] ?? "").trim().toUpperCase() === "MOM";

const toRows = (list: SiteData[]) =>
  list.map((r) => toRow(MKT_COLS, r as unknown as Record<string, any>));

async function fetchMom(): Promise<Row[]> {
  const res = await api.get<Paged<SiteData>>(
    "/site-data" + qs({ search: "MOM", page: 1, limit: 1000 })
  );
  return toRows(res.data).filter(isMom);
}

const matches = (r: Row, kw: string) =>
  !kw || Object.values(r.v).some((v) => v.toLowerCase().includes(kw.toLowerCase()));

export default function Home() {
  const router = useRouter();

  const [writable, setWritable] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [momCount, setMomCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");

  const [q, setQ] = useState("");
  const [qd, setQd] = useState("");
  const [f, setF] = useState<"all" | "mom">("all");
  const [pg, setPg] = useState(0);

  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<[string, string, string][] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");

  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    setWritable(canWrite(getUser()?.role));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setQd(q);
      setPg(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setLoadErr("");
    try {
      if (f === "mom") {
        const all = (await fetchMom()).filter((r) => matches(r, qd));
        if (id !== reqId.current) return;
        const pages = Math.max(1, Math.ceil(all.length / SZ));
        const p = Math.min(pg, pages - 1);
        setRows(all.slice(p * SZ, p * SZ + SZ));
        setTotal(all.length);
        setTotalPages(pages);
      } else {
        const res = await api.get<Paged<SiteData>>(
          "/site-data" + qs({ search: qd, page: pg + 1, limit: SZ })
        );
        if (id !== reqId.current) return;
        setRows(toRows(res.data));
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      }
    } catch (e) {
      if (id !== reqId.current) return;
      setLoadErr(e instanceof ApiError ? e.message : "Gagal memuat data.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [qd, pg, f]);

  useEffect(() => {
    load();
  }, [load]);

  const loadMom = useCallback(async () => {
    try {
      setMomCount((await fetchMom()).length);
    } catch {
      /* banner MOM tidak kritis */
    }
  }, []);

  useEffect(() => {
    loadMom();
  }, [loadMom]);

  function toast(t: string) {
    setToastMsg(t);
    setToastOn(true);
    setTimeout(() => setToastOn(false), 2800);
  }

  function openDrawer(r: Row) {
    setEditing(r);
    setForm({ ...r.v });
    setChanges(null);
    setConfirmDelete(false);
    setSaveErr("");
  }

  function closeDrawer() {
    setEditing(null);
    setChanges(null);
    setConfirmDelete(false);
    setSaveErr("");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function onSave() {
    if (!editing) return;
    const ch: [string, string, string][] = [];
    MKT_COLS.forEach((c) => {
      if (c.label !== MKT_KEY && form[c.label] !== editing.v[c.label]) {
        ch.push([c.label, editing.v[c.label], form[c.label]]);
      }
    });
    if (!ch.length) {
      toast("Tidak ada perubahan");
      return;
    }
    setSaveErr("");
    setChanges(ch);
  }

  async function onConfirm() {
    if (!editing || !changes) return;
    setSaving(true);
    setSaveErr("");
    try {
      const only = changes.map((x) => x[0]);
      await api.put(`/site-data/${editing.id}`, toPayload(MKT_COLS, form, only));

      const newMkt = (form["MKT"] ?? "").trim();
      const resolved = isMom(editing) && newMkt !== "" && newMkt.toUpperCase() !== "MOM";
      const n = changes.length;
      closeDrawer();
      toast(resolved ? "MKT resmi tercatat — MOM digantikan" : `Berhasil: ${n} kolom diperbarui`);
      load();
      loadMom();
    } catch (e) {
      setSaveErr(e instanceof ApiError ? e.message : "Gagal menyimpan perubahan.");
    } finally {
      setSaving(false);
    }
  }

  async function onConfirmDelete() {
    if (!editing) return;
    setSaving(true);
    setSaveErr("");
    try {
      await api.del(`/site-data/${editing.id}`);
      const keyVal = editing.v[MKT_KEY];
      closeDrawer();
      toast(`Data ${keyVal} berhasil dihapus`);
      load();
      loadMom();
    } catch (e) {
      setSaveErr(e instanceof ApiError ? e.message : "Gagal menghapus data.");
    } finally {
      setSaving(false);
    }
  }

  async function onDownload() {
    try {
      toast("Menyiapkan unduhan…");
      let all: Row[];
      if (f === "mom") {
        all = (await fetchMom()).filter((r) => matches(r, qd));
      } else {
        const res = await api.get<Paged<SiteData>>(
          "/site-data" + qs({ search: qd, page: 1, limit: 100000 })
        );
        all = toRows(res.data);
      }
      const head = MKT_COLS.map((c) => c.label);
      const lines = all.map((r) => MKT_COLS.map((c) => r.v[c.label]));
      const csv = [head, ...lines]
        .map((row) => row.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data-monitoring-mkt.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Gagal mengunduh data.");
    }
  }

  const open = editing !== null;

  return (
    <DashboardLayout>
      <div className="proto">
        <header className="top glass">
          <div className="crumb" aria-label="Lokasi halaman">
            <b>Monitoring MKT</b>
          </div>
        </header>

        <div>
          {momCount > 0 && (
            <div className="alert warn" role="status">
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d={WARN_PATH} />
              </svg>
              <span>
                <strong>{momCount} data berasal dari MOM.</strong> MKT resmi belum
                terbit dan wajib dikejar untuk menggantikan MOM.
              </span>
              <button
                className="btn"
                onClick={() => {
                  setF("mom");
                  setPg(0);
                }}
              >
                Tampilkan data MOM
              </button>
            </div>
          )}

          <div className="card glass">
            <div className="ttl">
              <div>
                <h1>Monitoring MKT Telkomsel</h1>
                <p className="sub">
                  Data MKT hasil upload Excel. Klik baris untuk melihat
                  {writable ? " atau mengedit" : ""} data.
                </p>
              </div>
            </div>

            <div className="bar">
              <input
                type="search"
                aria-label="Cari"
                value={q}
                placeholder="Cari site_id, site_name, MKT, atau PID"
                onChange={(e) => setQ(e.target.value)}
              />
              <select
                aria-label="Filter data"
                value={f}
                onChange={(e) => {
                  setF(e.target.value as "all" | "mom");
                  setPg(0);
                }}
              >
                <option value="all">Semua data</option>
                <option value="mom">MOM — MKT belum terbit</option>
              </select>
              <span className="grow" />
              <button className="btn dl" onClick={onDownload}>
                Download
              </button>
              {writable && (
                <button className="btn p" onClick={() => router.push("/upload-mkt")}>
                  Upload MKT
                </button>
              )}
            </div>

            {loadErr && (
              <div className="alert err" role="alert" style={{ marginTop: 16 }}>
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v6M12 16.5h.01" />
                </svg>
                <span>{loadErr}</span>
                <button className="btn" onClick={load}>
                  Coba lagi
                </button>
              </div>
            )}

            <div className="tw" style={{ opacity: loading && rows.length ? 0.6 : 1 }}>
              <table>
                <thead>
                  <tr>
                    {MKT_COLS.map((c) => (
                      <th key={c.label}>{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className="c"
                      tabIndex={0}
                      onClick={() => openDrawer(r)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openDrawer(r);
                      }}
                    >
                      {MKT_COLS.map((c) => {
                        const v = r.v[c.label];
                        return (
                          <td key={c.label} className={c.label === MKT_KEY ? "id" : undefined}>
                            {c.label === "MKT" && isMom(r) ? (
                              <span className="badge b-mom">MOM · MKT resmi belum terbit</span>
                            ) : v === "" ? (
                              <span className="ph">—</span>
                            ) : (
                              v
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {loading && rows.length === 0 && !loadErr && (
              <div className="empty">Memuat data…</div>
            )}
            {!loading && !loadErr && rows.length === 0 && (
              <div className="empty">
                Tidak ada data yang cocok. Ubah kata kunci atau filter.
              </div>
            )}

            <div className="pg">
              <span>
                {total
                  ? `Menampilkan ${pg * SZ + 1}–${pg * SZ + rows.length} dari ${total} data`
                  : "0 data"}
              </span>
              <span>
                <button className="btn" disabled={pg === 0} onClick={() => setPg(pg - 1)}>
                  Sebelumnya
                </button>{" "}
                <button
                  className="btn"
                  disabled={pg >= totalPages - 1}
                  onClick={() => setPg(pg + 1)}
                >
                  Berikutnya
                </button>
              </span>
            </div>
          </div>
        </div>

        {/* Drawer detail */}
        <aside
          className={"drawer" + (open ? " open" : "")}
          aria-label="Detail dan edit data"
          aria-hidden={!open}
        >
          <h2>Detail data MKT</h2>
          <p className="ph" style={{ margin: 0 }}>
            {editing
              ? `Record: ${MKT_KEY} = ${editing.v[MKT_KEY]}.` +
                (writable ? " Hanya kolom yang Anda ubah yang akan diperbarui." : "")
              : ""}
          </p>

          {editing && isMom(editing) && (
            <div className="alert warn" style={{ margin: "14px 0 0" }}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d={WARN_PATH} />
              </svg>
              <span>
                Data ini berasal dari <strong>MOM</strong>. Isi kolom MKT dengan nomor resmi
                setelah terbit untuk menggantikan MOM.
              </span>
            </div>
          )}

          {saveErr && (
            <div className="alert err" role="alert" style={{ margin: "14px 0 0" }}>
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6M12 16.5h.01" />
              </svg>
              <span>{saveErr}</span>
            </div>
          )}

          {editing && !changes && !confirmDelete && (
            <>
              <div>
                {MKT_COLS.map((c, k) => {
                  const isKey = c.label === MKT_KEY;
                  const val = form[c.label] ?? "";
                  const options = c.kind === "enum" ? enumLabels(c.enumType!) : [];
                  return (
                    <div key={c.label}>
                      <label htmlFor={"fd" + k}>
                        {c.label}
                        {isKey ? " (kunci data, tidak dapat diubah)" : ""}
                      </label>
                      {c.kind === "enum" ? (
                        <select
                          id={"fd" + k}
                          value={val}
                          disabled={!writable}
                          onChange={(e) => setForm({ ...form, [c.label]: e.target.value })}
                        >
                          <option value="">—</option>
                          {val && !options.includes(val) && <option value={val}>{val}</option>}
                          {options.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={"fd" + k}
                          value={val}
                          readOnly={isKey || !writable}
                          onChange={(e) => setForm({ ...form, [c.label]: e.target.value })}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="row">
                {writable && (
                  <button className="btn p" onClick={onSave}>
                    Simpan perubahan
                  </button>
                )}
                <button className="btn" onClick={closeDrawer}>
                  {writable ? "Batal" : "Tutup"}
                </button>
                {writable && (
                  <button
                    className="btn"
                    style={{ marginLeft: "auto", color: "#ef4444" }}
                    onClick={() => {
                      setSaveErr("");
                      setConfirmDelete(true);
                    }}
                  >
                    Hapus
                  </button>
                )}
              </div>
            </>
          )}

          {editing && confirmDelete && (
            <div>
              <h2 style={{ fontSize: 15, margin: "16px 0 0" }}>Konfirmasi hapus data</h2>
              <p className="ph" style={{ margin: "6px 0 0" }}>
                Yakin ingin menghapus record{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {MKT_KEY} = {editing.v[MKT_KEY]}
                </strong>{" "}
                secara permanen dari database?
              </p>
              <div className="row">
                <button className="btn p" onClick={onConfirmDelete} disabled={saving}>
                  {saving ? "Menghapus…" : "Ya, hapus data"}
                </button>
                <button
                  className="btn"
                  onClick={() => setConfirmDelete(false)}
                  disabled={saving}
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          {editing && changes && (
            <div>
              <h2 style={{ fontSize: 15, margin: "16px 0 0" }}>Konfirmasi perubahan</h2>
              <p className="ph" style={{ margin: "4px 0 0" }}>
                Record:{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {MKT_KEY} = {editing.v[MKT_KEY]}
                </strong>
                . Kolom lain tidak berubah.
              </p>
              <table className="mini">
                <thead>
                  <tr>
                    <th>Kolom</th>
                    <th>Sebelum</th>
                    <th>Sesudah</th>
                  </tr>
                </thead>
                <tbody>
                  {changes.map((x) => (
                    <tr key={x[0]}>
                      <td>{x[0]}</td>
                      <td>{x[1] === "" ? "—" : x[1]}</td>
                      <td>
                        <strong>{x[2] === "" ? "(kosong)" : x[2]}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row">
                <button className="btn p" onClick={onConfirm} disabled={saving}>
                  {saving ? "Menyimpan…" : "Konfirmasi dan simpan"}
                </button>
                <button className="btn" onClick={() => setChanges(null)} disabled={saving}>
                  Kembali
                </button>
              </div>
            </div>
          )}
        </aside>

        <div className={"toast" + (toastOn ? " show" : "")} role="status">
          {toastMsg}
        </div>
      </div>
    </DashboardLayout>
  );
}