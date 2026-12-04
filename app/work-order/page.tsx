"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
// Sesuaikan path ini dengan lokasi mkt-prototype.css di project-mu
import "../mkt-prototype.css";

type Origin = "lama" | "baru" | "edit";
type Row = { v: Record<string, string>; o: Origin };

const COLS = [
  "Bulan", "Customer Table", "TG / ETG", "Batch", "SOW KOM", "Name",
  "WO Release Date", "Sales Order", "Project ID", "PID Reference", "Old Site ID",
  "Site ID Tenant", "Site Name Tenant", "Region", "Area", "District or City",
  "Province", "Product Scope", "Scope Table", "Catalog Table",
  "Deployment Status", "Detail Deployment", "IOMS Status",
];
const KEY = "Site ID Tenant";
const IDS = ["Project ID", "PID Reference", "Old Site ID", "Site ID Tenant"];
const OPS = ["Semua", "Telkomsel", "Telkom", "Indosat", "Operator lain"];
const DATE_COLS = ["WO Release Date"];
const AB = "ABC";
const SZ = 8;

const LBL: Record<Origin, [string, string]> = {
  lama: ["Data lama", "b-lama"],
  baru: ["Baru", "b-baru"],
  edit: ["Diedit manual", "b-edit"],
};

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const p2 = (n: number) => String(n).padStart(2, "0");
const isDate = (col: string) => DATE_COLS.indexOf(col) > -1;
function fmtD(i: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(i || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : i || "";
}
function todayIso() {
  const t = new Date();
  return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
}

function makeRow(op: string, code: string, i: number): Row {
  const v: Record<string, string> = {};
  COLS.forEach((c) => (v[c] = "Contoh " + AB[i % 3]));
  v["Customer Table"] = op;
  v["WO Release Date"] = "2025-01-" + p2(1 + ((i * 3) % 28));
  v["Site ID Tenant"] = "CONTOH-" + code;
  v["Project ID"] = "PID-CONTOH-" + code;
  v["Old Site ID"] = "OLD-CONTOH-" + code;
  v["Site Name Tenant"] = "Site contoh " + code;
  return { v, o: "lama" };
}

function initialRows(): Row[] {
  const rows: Row[] = [];
  for (let i = 1; i <= 8; i++) rows.push(makeRow("Telkomsel", "W-0" + i, i));
  [["Telkom", "T"], ["Indosat", "I"], ["Operator lain", "L"]].forEach((o) => {
    for (let j = 1; j <= 3; j++) rows.push(makeRow(o[0], o[1] + "-0" + j, j));
  });
  return rows;
}

type Cal = { y: number; m: number; a: { top: number; bottom: number; left: number } };

export default function WorkOrderPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [by, setBy] = useState("Site ID Tenant");
  const [q, setQ] = useState("");
  const [op, setOp] = useState("Semua");
  const [pg, setPg] = useState(0);

  const [editKey, setEditKey] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<[string, string, string][] | null>(null);
  const [cal, setCal] = useState<Cal | null>(null);
  const calRef = useRef<HTMLDivElement>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const editing = rows.find((r) => r.v[KEY] === editKey) ?? null;

  function list(o: string) {
    const kw = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (o !== "Semua" && r.v["Customer Table"] !== o) return false;
      if (kw && String(r.v[by]).toLowerCase().indexOf(kw) < 0) return false;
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

  function openDrawer(key: string) {
    const r = rows.find((x) => x.v[KEY] === key);
    if (!r) return;
    setForm({ ...r.v });
    setChanges(null);
    setCal(null);
    setEditKey(key);
  }

  function closeDrawer() {
    setEditKey(null);
    setChanges(null);
    setCal(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditKey(null);
        setChanges(null);
        setCal(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* tutup kalender saat klik di luar */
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

  /* posisi kalender */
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
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setCal({ ...cal, m, y });
  }

  function onSave() {
    if (!editing) return;
    const ch: [string, string, string][] = [];
    COLS.forEach((col) => {
      if (col !== KEY && form[col] !== editing.v[col]) ch.push([col, editing.v[col], form[col]]);
    });
    if (!ch.length) {
      toast("Tidak ada perubahan");
      return;
    }
    setChanges(ch);
    setCal(null);
  }

  function onConfirm() {
    if (!editing || !changes) return;
    const n = changes.length;
    setRows((prev) =>
      prev.map((r) => {
        if (r.v[KEY] !== editing.v[KEY]) return r;
        const v = { ...r.v };
        changes.forEach((x) => (v[x[0]] = x[2]));
        return { v, o: "edit" };
      })
    );
    closeDrawer();
    toast("Berhasil: " + n + " kolom diperbarui");
  }

  const open = editKey !== null;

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
          <button type="button" className="cn" aria-label="Bulan sebelumnya" onClick={() => shiftMonth(-1)}>‹</button>
          <select aria-label="Bulan" value={m} onChange={(e) => setCal({ ...cal, m: +e.target.value })}>
            {MONTHS.map((x, i) => <option key={x} value={i}>{x}</option>)}
          </select>
          <select aria-label="Tahun" value={y} onChange={(e) => setCal({ ...cal, y: +e.target.value })}>
            {years.map((yy) => <option key={yy}>{yy}</option>)}
          </select>
          <button type="button" className="cn" aria-label="Bulan berikutnya" onClick={() => shiftMonth(1)}>›</button>
        </div>
        <div className="cw">{WD.map((x) => <span key={x}>{x}</span>)}</div>
        <div className="cg">
          {cells.map(({ d, iso }) => (
            <button
              key={iso}
              type="button"
              className={"cd" + (d.getMonth() !== m ? " out" : "") + (iso === sel ? " sel" : "") + (iso === ti ? " today" : "")}
              aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`}
              onClick={() => setDate(iso)}
            >
              {d.getDate()}
            </button>
          ))}
        </div>
        <div className="cf">
          <button type="button" className="btn sm" onClick={() => setDate("")}>Hapus</button>
          <button type="button" className="btn sm" onClick={() => setDate(todayIso())}>Hari ini</button>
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
              <span
                className="tag"
                title="Data contoh — bukan data real. Daftar operator belum diketahui, ini placeholder."
              >
                Data contoh
              </span>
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
                  <option key={x} value={x}>Cari: {x}</option>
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
              <button
                className="btn dl"
                onClick={() => toast("Simulasi: data sesuai filter akan diunduh. Format file belum ditentukan.")}
              >
                Download
              </button>
              <button className="btn p" onClick={() => router.push("/upload-work-order")}>
                Upload Work Order
              </button>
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

            <div className="tw">
              <table>
                <thead>
                  <tr>
                    <th className="stc">Asal data</th>
                    {COLS.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {slice.map((r) => (
                    <tr
                      key={r.v[KEY]}
                      className="c"
                      tabIndex={0}
                      onClick={() => openDrawer(r.v[KEY])}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openDrawer(r.v[KEY]);
                      }}
                    >
                      <td className="stc">
                        <span className={"badge " + LBL[r.o][1]}>{LBL[r.o][0]}</span>
                      </td>
                      {COLS.map((col) => {
                        const v = r.v[col];
                        return (
                          <td key={col} className={col === KEY ? "id" : undefined}>
                            {v === "" ? <span className="ph">—</span> : isDate(col) ? fmtD(v) : v}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {l.length === 0 && (
              <div className="empty">
                Tidak ada data yang cocok. Ubah kata kunci atau pilih operator lain.
              </div>
            )}

            <div className="pg">
              <span>
                {l.length
                  ? `Menampilkan ${page * SZ + 1}–${page * SZ + slice.length} dari ${l.length} data contoh`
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
              ? `Record: ${KEY} = ${editing.v[KEY]}. Hanya kolom yang Anda ubah yang akan diperbarui.`
              : ""}
          </p>

          {editing && !changes && (
            <>
              <div>
                {COLS.map((col, k) => (
                  <div key={col}>
                    <label htmlFor={"fd" + k}>
                      {col}
                      {col === KEY ? " (kunci data, tidak dapat diubah)" : ""}
                    </label>
                    {isDate(col) ? (
                      <div className="dp">
                        <input
                          id={"fd" + k}
                          className="dpi"
                          readOnly
                          placeholder="Pilih tanggal"
                          value={fmtD(form[col] ?? "")}
                          aria-haspopup="dialog"
                          onClick={(e) => (cal ? setCal(null) : openCal(e.currentTarget))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
                              e.preventDefault();
                              openCal(e.currentTarget);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="dpb"
                          aria-label={"Buka kalender " + col}
                          onClick={(e) => (cal ? setCal(null) : openCal(e.currentTarget))}
                        >
                          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="3" y="5" width="18" height="16" rx="2" />
                            <path d="M3 10h18M8 3v4M16 3v4" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <input
                        id={"fd" + k}
                        value={form[col] ?? ""}
                        readOnly={col === KEY}
                        onChange={(e) => setForm({ ...form, [col]: e.target.value })}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="row">
                <button className="btn p" onClick={onSave}>Simpan perubahan</button>
                <button className="btn" onClick={closeDrawer}>Batal</button>
              </div>
            </>
          )}

          {editing && changes && (
            <div>
              <h2 style={{ fontSize: 15, margin: "16px 0 0" }}>Konfirmasi perubahan</h2>
              <p className="ph" style={{ margin: "4px 0 0" }}>
                Record:{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {KEY} = {editing.v[KEY]}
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
                      <td>{x[1] === "" ? "—" : isDate(x[0]) ? fmtD(x[1]) : x[1]}</td>
                      <td>
                        <strong>{x[2] === "" ? "(kosong)" : isDate(x[0]) ? fmtD(x[2]) : x[2]}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row">
                <button className="btn p" onClick={onConfirm}>Konfirmasi dan simpan</button>
                <button className="btn" onClick={() => setChanges(null)}>Kembali</button>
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