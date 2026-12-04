"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { api, ApiError, qs } from "@/lib/api";
import { canWrite, getUser } from "@/lib/auth";
import { enumLabels } from "@/lib/labels";
import { WO_COLS, WO_KEY, toPayload, toRow, type Row } from "@/lib/mapping";
import type { Paged, WorkOrder } from "@/lib/types";
import "../mkt-prototype.css";

const IDS = ["Project ID", "PID Reference", "Old Site ID", "Site ID Tenant"];
const OPS = ["Semua", "Telkomsel", "Telkom", "Indosat", "Operator lain"];
const SZ = 8;

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const p2 = (n: number) => String(n).padStart(2, "0");
function fmtD(i: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(i || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : i || "";
}
function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
}

type Cal = { y: number; m: number; a: { top: number; bottom: number; left: number } };

export default function WorkOrderPage() {
  const router = useRouter();
  const [writable, setWritable] = useState(false);
  const [allRows, setAllRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");

  const [by, setBy] = useState("Site ID Tenant");
  const [q, setQ] = useState("");
  const [op, setOp] = useState("Semua");
  const [pg, setPg] = useState(0);

  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<[string, string, string][] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");

  const [cal, setCal] = useState<Cal | null>(null);
  const calRef = useRef<HTMLDivElement>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  useEffect(() => {
    setWritable(canWrite(getUser()?.role));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadErr("");
    try {
      const res = await api.get<Paged<WorkOrder>>(
        "/data-workorder" + qs({ page: 1, limit: 10000 })
      );
      const list = Array.isArray(res) ? res : res.data ?? [];
      setAllRows(list.map((r) => toRow(WO_COLS, r as unknown as Record<string, any>)));
    } catch (e) {
      setLoadErr(e instanceof ApiError ? e.message : "Gagal memuat data Work Order.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function list(o: string) {
    const kw = q.trim().toLowerCase();
    return allRows.filter((r) => {
      if (o !== "Semua") {
        const cust = (r.v["Customer Table"] ?? "").toLowerCase();
        if (o === "Operator lain") {
          if (["telkomsel", "telkom", "indosat"].includes(cust)) return false;
        } else if (cust !== o.toLowerCase()) {
          return false;
        }
      }
      if (kw && String(r.v[by] ?? "").toLowerCase().indexOf(kw) < 0) return false;
      return true;
    });
  }

  const l = list(op);
  const max = Math.max(0, Math.ceil(l.length / SZ) - 1);
  const page = Math.min(pg, max);
  const slice = l.slice(page * SZ, page * SZ + SZ);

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
    setCal(null);
  }

  function closeDrawer() {
    setEditing(null);
    setChanges(null);
    setConfirmDelete(false);
    setSaveErr("");
    setCal(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!cal) return;
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("#cal") || t.closest(".dp")) return;
      setCal(null);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [cal]);

  useEffect(() => {
    const c = calRef.current;
    if (!cal || !c) return;
    const h = c.offsetHeight;
    const w = c.offsetWidth;
    let top = cal.a.bottom + 6;
    if (top + h > innerHeight - 8) top = cal.a.top - h - 6;
    c.style.top = Math.max(8, top) + "px";
    c.style.left = Math.max(8, Math.min(cal.a.left, innerWidth - w - 8)) + "px";
  }, [cal?.a]); // eslint-disable-line react-hooks/exhaustive-deps

  function openCal(el: HTMLElement) {
    if (!writable) return;
    const box = el.closest(".dp") as HTMLElement;
    const r = box.getBoundingClientRect();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(form["WO Release Date"] || "");
    const t = new Date();
    setCal({
      y: m ? +m[1] : t.getFullYear(),
      m: m ? +m[2] - 1 : t.getMonth(),
      a: { top: r.top, bottom: r.bottom, left: r.left },
    });
  }

  function setDate(iso: string) {
    setForm((f) => ({ ...f, "WO Release Date": iso }));
    setCal(null);
  }

  function shiftMonth(n: number) {
    if (!cal) return;
    let m = cal.m + n;
    let y = cal.y;
    if (m < 0) {
      m = 11;
      y--;
    }
    if (m > 11) {
      m = 0;
      y++;
    }
    setCal({ ...cal, m, y });
  }

  function onSave() {
    if (!editing) return;
    const ch: [string, string, string][] = [];
    WO_COLS.forEach((col) => {
      if (col.label !== WO_KEY && form[col.label] !== editing.v[col.label]) {
        ch.push([col.label, editing.v[col.label], form[col.label]]);
      }
    });
    if (!ch.length) {
      toast("Tidak ada perubahan");
      return;
    }
    setSaveErr("");
    setChanges(ch);
    setCal(null);
  }

  async function onConfirm() {
    if (!editing || !changes) return;
    setSaving(true);
    setSaveErr("");
    try {
      const only = changes.map((x) => x[0]);
      await api.put(`/data-workorder/${editing.id}`, toPayload(WO_COLS, form, only));
      const n = changes.length;
      closeDrawer();
      toast(`Berhasil: ${n} kolom diperbarui`);
      load();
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
      await api.del(`/data-workorder/${editing.id}`);
      const keyVal = editing.v[WO_KEY] || `ID #${editing.id}`;
      closeDrawer();
      toast(`Data ${keyVal} berhasil dihapus`);
      load();
    } catch (e) {
      setSaveErr(e instanceof ApiError ? e.message : "Gagal menghapus data.");
    } finally {
      setSaving(false);
    }
  }

  function onDownload() {
    const head = WO_COLS.map((c) => c.label);
    const lines = l.map((r) => WO_COLS.map((c) => r.v[c.label]));
    const csv = [head, ...lines]
      .map((row) => row.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data-work-order.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const open = editing !== null;

  function renderCal() {
    if (!cal) return null;
    const sel = form["WO Release Date"];
    const { y, m } = cal;
    const off = (new Date(y, m, 1).getDay() + 6) % 7;
    const ti = todayIso();
    const years: number[] = [];
    for (let yy = Math.min(1990, y); yy <= Math.max(2060, y); yy++) years.push(yy);
    const cells = Array.from({ length: 42 }, (_, n) => {
      const d = new Date(y, m, 1 - off + n);
      const iso = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
      return { d, iso };
    });
    return (
      <div
        ref={calRef}
        className="cal"
        id="cal"
        role="dialog"
        aria-label="Pilih tanggal"
        style={{ top: cal.a.bottom + 6, left: cal.a.left }}
      >
        <div className="ch">
          <button
            type="button"
            className="cn"
            aria-label="Bulan sebelumnya"
            onClick={() => shiftMonth(-1)}
          >
            ‹
          </button>
          <select
            aria-label="Bulan"
            value={m}
            onChange={(e) => setCal({ ...cal, m: +e.target.value })}
          >
            {MONTHS.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <select
            aria-label="Tahun"
            value={y}
            onChange={(e) => setCal({ ...cal, y: +e.target.value })}
          >
            {years.map((yy) => (
              <option key={yy}>{yy}</option>
            ))}
          </select>
          <button
            type="button"
            className="cn"
            aria-label="Bulan berikutnya"
            onClick={() => shiftMonth(1)}
          >
            ›
          </button>
        </div>
        <div className="cw">
          {WD.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <div className="cg">
          {cells.map(({ d, iso }) => (
            <button
              key={iso}
              type="button"
              className={
                "cd" +
                (d.getMonth() !== m ? " out" : "") +
                (iso === sel ? " sel" : "") +
                (iso === ti ? " today" : "")
              }
              aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`}
              onClick={() => setDate(iso)}
            >
              {d.getDate()}
            </button>
          ))}
        </div>
        <div className="cf">
          <button type="button" className="btn sm" onClick={() => setDate("")}>
            Hapus
          </button>
          <button type="button" className="btn sm" onClick={() => setDate(todayIso())}>
            Hari ini
          </button>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="proto">
        <header className="top glass">
          <div className="crumb" aria-label="Lokasi halaman">
            <b>Data Work Order</b>
          </div>
        </header>

        <div>
          <div className="card glass">
            <div className="ttl">
              <div>
                <h1>Data Work Order</h1>
                <p className="sub">
                  Data dari file Excel Work Order yang berisi banyak operator. Pilih
                  operator untuk melihat datanya.
                </p>
              </div>
            </div>

            <div className="bar">
              <select
                aria-label="Cari berdasarkan"
                value={by}
                onChange={(e) => {
                  setBy(e.target.value);
                  setPg(0);
                }}
              >
                {IDS.map((x) => (
                  <option key={x} value={x}>
                    Cari: {x}
                  </option>
                ))}
              </select>
              <input
                type="search"
                aria-label="Cari"
                value={q}
                placeholder={"Cari berdasarkan " + by}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPg(0);
                }}
              />
              <span className="grow" />
              <button className="btn dl" onClick={onDownload}>
                Download
              </button>
              {writable && (
                <button className="btn p" onClick={() => router.push("/upload-work-order")}>
                  Upload Work Order
                </button>
              )}
            </div>

            <div className="chips" role="group" aria-label="Filter operator (Customer Table)">
              {OPS.map((o) => (
                <button
                  key={o}
                  className={"chip" + (o === op ? " on" : "")}
                  aria-pressed={o === op}
                  onClick={() => {
                    setOp(o);
                    setPg(0);
                  }}
                >
                  {o}
                  <small>{list(o).length}</small>
                </button>
              ))}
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

            <div className="tw" style={{ opacity: loading && slice.length ? 0.6 : 1 }}>
              <table>
                <thead>
                  <tr>
                    {WO_COLS.map((col) => (
                      <th key={col.label}>{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {slice.map((r) => (
                    <tr
                      key={r.id}
                      className="c"
                      tabIndex={0}
                      onClick={() => openDrawer(r)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openDrawer(r);
                      }}
                    >
                      {WO_COLS.map((col) => {
                        const v = r.v[col.label];
                        return (
                          <td
                            key={col.label}
                            className={col.label === WO_KEY ? "id" : undefined}
                          >
                            {v === "" ? (
                              <span className="ph">—</span>
                            ) : col.kind === "date" ? (
                              fmtD(v)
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

            {loading && slice.length === 0 && !loadErr && (
              <div className="empty">Memuat data…</div>
            )}
            {!loading && !loadErr && l.length === 0 && (
              <div className="empty">
                Tidak ada data yang cocok. Ubah kata kunci atau pilih operator lain.
              </div>
            )}

            <div className="pg">
              <span>
                {l.length
                  ? `Menampilkan ${page * SZ + 1}–${page * SZ + slice.length} dari ${l.length} data`
                  : "0 data"}
              </span>
              <span>
                <button className="btn" disabled={page === 0} onClick={() => setPg(page - 1)}>
                  Sebelumnya
                </button>{" "}
                <button className="btn" disabled={page >= max} onClick={() => setPg(page + 1)}>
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
          onScroll={() => setCal(null)}
        >
          <h2>Detail data Work Order</h2>
          <p className="ph" style={{ margin: 0 }}>
            {editing
              ? `Record: ${WO_KEY} = ${editing.v[WO_KEY] || `#${editing.id}`}.` +
                (writable ? " Hanya kolom yang Anda ubah yang akan diperbarui." : "")
              : ""}
          </p>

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
                {WO_COLS.map((col, k) => {
                  const isKey = col.label === WO_KEY;
                  const val = form[col.label] ?? "";
                  const options = col.kind === "enum" ? enumLabels(col.enumType!) : [];
                  return (
                    <div key={col.label}>
                      <label htmlFor={"fd" + k}>
                        {col.label}
                        {isKey ? " (kunci data, tidak dapat diubah)" : ""}
                      </label>
                      {col.kind === "date" ? (
                        <div className="dp">
                          <input
                            id={"fd" + k}
                            className="dpi"
                            readOnly
                            placeholder="Pilih tanggal"
                            value={fmtD(val)}
                            aria-haspopup="dialog"
                            aria-expanded={cal !== null}
                            onClick={(e) => openCal(e.currentTarget)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openCal(e.currentTarget);
                              }
                            }}
                          />
                          {writable && (
                            <button
                              type="button"
                              className="dpb"
                              aria-label="Buka kalender"
                              onClick={(e) => openCal(e.currentTarget)}
                            >
                              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="16" rx="2" />
                                <path d="M16 3v4M8 3v4M3 10h18" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ) : col.kind === "enum" ? (
                        <select
                          id={"fd" + k}
                          value={val}
                          disabled={!writable}
                          onChange={(e) => setForm({ ...form, [col.label]: e.target.value })}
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
                          onChange={(e) => setForm({ ...form, [col.label]: e.target.value })}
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
                  {WO_KEY} = {editing.v[WO_KEY] || `#${editing.id}`}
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
                  {WO_KEY} = {editing.v[WO_KEY] || `#${editing.id}`}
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

        {renderCal()}

        <div className={"toast" + (toastOn ? " show" : "")} role="status">
          {toastMsg}
        </div>
      </div>
    </DashboardLayout>
  );
}