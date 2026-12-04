"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import "./mkt-prototype.css";

type Origin = "lama" | "baru" | "edit";
type Row = { v: Record<string, string>; o: Origin; m: boolean };

const COLS = [
  "MKT", "SOW", "MKT Status", "Status PID", "PID", "PID Year", "PORTOFOLIO",
  "region", "site_id", "site_name", "Progress Project", "Status IOMS", "Remarks",
  "Status PO", "PO", "capex_batch", "sow_equipment", "update_infra_type",
  "tower_provider",
];
const KEY = "site_id";
const IDS = ["MKT", "PID", "site_id"];
const AB = "ABC";
const SZ = 8;

const LBL: Record<Origin, [string, string]> = {
  lama: ["Data lama", "b-lama"],
  baru: ["Baru", "b-baru"],
  edit: ["Diedit manual", "b-edit"],
};

function makeRow(i: number): Row {
  const n = String(i).padStart(3, "0");
  const v: Record<string, string> = {};
  COLS.forEach((c) => (v[c] = "Contoh " + AB[i % 3]));
  v["MKT"] = "MKT-CONTOH-" + (1 + Math.floor((i - 1) / 4));
  v["PID"] = i <= 8 ? "PID-CONTOH-" + n : "";
  v["site_id"] = "CONTOH-" + n;
  v["site_name"] = "Site contoh " + n;
  v["Remarks"] = "Catatan contoh";
  return { v, o: "lama", m: false };
}

function initialRows(): Row[] {
  const rows = Array.from({ length: 12 }, (_, k) => makeRow(k + 1));
  rows[5].o = "edit";
  rows[5].v["Remarks"] = "Diedit manual";
  rows[2].m = true;
  rows[2].v["MKT"] = "";
  rows[9].m = true;
  rows[9].v["MKT"] = "";
  return rows;
}

function Icon({ d }: { d: string }) {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function Home() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [by, setBy] = useState("site_id");
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const [pg, setPg] = useState(0);

  const [editKey, setEditKey] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [changes, setChanges] = useState<[string, string, string][] | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const momCount = rows.filter((r) => r.m).length;
  const editing = rows.find((r) => r.v[KEY] === editKey) ?? null;

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (!(f === "all" || r.o === f || (f === "mom" && r.m))) return false;
      if (kw && String(r.v[by]).toLowerCase().indexOf(kw) < 0) return false;
      return true;
    });
  }, [rows, q, by, f]);

  const max = Math.max(0, Math.ceil(list.length / SZ) - 1);
  const page = Math.min(pg, max);
  const slice = list.slice(page * SZ, page * SZ + SZ);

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
    setEditKey(key);
  }

  function closeDrawer() {
    setEditKey(null);
    setChanges(null);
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
    COLS.forEach((col) => {
      if (col !== KEY && form[col] !== editing.v[col]) {
        ch.push([col, editing.v[col], form[col]]);
      }
    });
    if (!ch.length) {
      toast("Tidak ada perubahan");
      return;
    }
    setChanges(ch);
  }

  function onConfirm() {
    if (!editing || !changes) return;
    const was = editing.m;
    setRows((prev) =>
      prev.map((r) => {
        if (r.v[KEY] !== editing.v[KEY]) return r;
        const v = { ...r.v };
        changes.forEach((x) => (v[x[0]] = x[2]));
        let m = r.m;
        if (m && v["MKT"].trim()) m = false;
        return { v, o: "edit", m };
      })
    );
    const n = changes.length;
    closeDrawer();
    const resolved = was && (form["MKT"] ?? "").trim() !== "";
    toast(resolved ? "MKT resmi tercatat — MOM digantikan" : "Berhasil: " + n + " kolom diperbarui");
  }

  const open = editKey !== null;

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
              <Icon d="M12 3l10 18H2L12 3zM12 10v5M12 18h.01" />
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
                  Data MKT hasil upload Excel. Klik baris untuk melihat atau
                  mengedit data.
                </p>
              </div>
              <span className="tag" title="Data contoh — bukan data real.">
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
              <select
                aria-label="Filter asal data"
                value={f}
                onChange={(e) => {
                  setF(e.target.value);
                  setPg(0);
                }}
              >
                <option value="all">Semua data</option>
                <option value="mom">MOM — MKT belum terbit</option>
                <option value="baru">Baru dari upload terakhir</option>
                <option value="edit">Sudah diedit manual</option>
                <option value="lama">Data lama</option>
              </select>
              <span className="grow" />
              <button
                className="btn dl"
                onClick={() =>
                  toast("Simulasi: data sesuai filter akan diunduh. Format file belum ditentukan.")
                }
              >
                Download
              </button>
              <button className="btn p" onClick={() => router.push("/upload-mkt")}>
                Upload MKT
              </button>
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
                            {col === "MKT" && r.m ? (
                              <span className="badge b-mom">
                                MOM · MKT resmi belum terbit
                              </span>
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

            {list.length === 0 && (
              <div className="empty">
                Tidak ada data yang cocok. Ubah kata kunci atau filter.
              </div>
            )}

            <div className="pg">
              <span>
                {list.length
                  ? `Menampilkan ${page * SZ + 1}–${page * SZ + slice.length} dari ${list.length} data contoh`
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
        >
          <h2>Detail data MKT</h2>
          <p className="ph" style={{ margin: 0 }}>
            {editing
              ? `Record: ${KEY} = ${editing.v[KEY]}. Hanya kolom yang Anda ubah yang akan diperbarui.`
              : ""}
          </p>

          {editing?.m && (
            <div className="alert warn" style={{ margin: "14px 0 0" }}>
              <Icon d="M12 3l10 18H2L12 3zM12 10v5M12 18h.01" />
              <span>
                Data ini berasal dari <strong>MOM</strong>. Isi kolom MKT dengan
                nomor resmi setelah terbit untuk menggantikan MOM.
              </span>
            </div>
          )}

          {editing && !changes && (
            <>
              <div>
                {COLS.map((col, k) => (
                  <div key={col}>
                    <label htmlFor={"fd" + k}>
                      {col}
                      {col === KEY ? " (kunci data, tidak dapat diubah)" : ""}
                    </label>
                    <input
                      id={"fd" + k}
                      value={form[col] ?? ""}
                      readOnly={col === KEY}
                      onChange={(e) => setForm({ ...form, [col]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div className="row">
                <button className="btn p" onClick={onSave}>
                  Simpan perubahan
                </button>
                <button className="btn" onClick={closeDrawer}>
                  Batal
                </button>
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
                      <td>{x[1] === "" ? "—" : x[1]}</td>
                      <td>
                        <strong>{x[2] === "" ? "(kosong)" : x[2]}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row">
                <button className="btn p" onClick={onConfirm}>
                  Konfirmasi dan simpan
                </button>
                <button className="btn" onClick={() => setChanges(null)}>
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