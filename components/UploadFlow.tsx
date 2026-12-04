"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";

export type UploadConfig = {
  name: string; // "MKT" | "Work Order"
  group: string; // teks breadcrumb
  dataHref: string; // halaman data
  keyLabel: string; // kolom kunci
  secondLabel: string; // kolom kedua di tabel hasil
  nw: [string, string][]; // data baru: [kunci, kolom kedua]
  skip: { id: string; second: string; protected?: boolean }[];
  showProtected?: boolean;
};

const STEPS = [
  "Membaca file Excel",
  "Mengambil Site ID tiap baris",
  "Memeriksa Site ID yang sudah ada",
  "Memasukkan data baru dan melewati data lama",
];

const WARN_PATH = "M12 3l10 18H2L12 3zM12 10v5M12 18h.01";

export default function UploadFlow({ cfg }: { cfg: UploadConfig }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [view, setView] = useState<"up" | "res">("up");
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [scan, setScan] = useState<number | null>(null);
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<"new" | "skip">("new");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function toast(t: string) {
    setToastMsg(t);
    setToastOn(true);
    setTimeout(() => setToastOn(false), 2800);
  }

  function pick(f?: File) {
    if (!f) return;
    const ok = [".xlsx", ".xls", ".csv"].some((ext) =>
      f.name.toLowerCase().endsWith(ext)
    );
    if (!ok) {
      toast("Format file harus .xlsx, .xls, atau .csv.");
      return;
    }
    setFile(f);
    setErr(false);
  }

  function clearFile() {
    setFile(null);
    setScan(null);
    setErr(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function run() {
    if (!file) return;
    setErr(false);
    let k = 0;
    const done = () => {
      setScan(null);
      setTab("new");
      setView("res");
    };
    const tick = () => {
      setScan(k);
      k++;
      timer.current = setTimeout(k < STEPS.length ? tick : done, 600);
    };
    tick();
  }

  const protectedCount = cfg.skip.filter((s) => s.protected).length;
  const running = scan !== null;

  return (
    <DashboardLayout>
      <div className="proto">
        <header className="top glass">
          <div className="crumb" aria-label="Lokasi halaman">
            <span>{cfg.group}</span>
            <span className="sep">/</span>
            <b>{view === "up" ? "Upload" : "Hasil scanning"}</b>
          </div>
        </header>

        {view === "up" ? (
          <div>
            <h1>Upload Excel {cfg.name}</h1>
            <p className="sub">
              Pilih satu file Excel. Site ID yang sudah ada dilewati dan tidak
              menimpa data, termasuk data yang sudah diedit di website.
            </p>

            <div className="card glass">
              {!file ? (
                <div
                  className={"drop" + (over ? " over" : "")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(true);
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setOver(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    pick(e.dataTransfer.files?.[0]);
                  }}
                >
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
                  </svg>
                  <p>
                    <strong>Tarik file Excel ke sini</strong>
                  </p>
                  <p className="ph">atau</p>
                  <button className="btn" onClick={() => inputRef.current?.click()}>
                    Pilih file
                  </button>
                  <p className="ph" style={{ fontSize: 13 }}>
                    Format file belum diketahui. Sementara diizinkan .xlsx, .xls, .csv.
                  </p>
                </div>
              ) : (
                <div className="fileinfo">
                  <span>{file.name}</span>
                  <span className="ph">{(file.size / 1024).toFixed(1)} KB</span>
                  <span className="grow" />
                  <button className="btn" onClick={clearFile}>
                    Ganti file
                  </button>
                </div>
              )}

              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hide"
                onChange={(e) => pick(e.target.files?.[0])}
              />

              <div className="acts">
                <button className="btn p" disabled={!file || running} onClick={run}>
                  Proses scanning
                </button>
                <span className="ph">{file ? "" : "Pilih file dulu."}</span>
                <span className="grow" />
                <button className="btn" onClick={() => router.push(cfg.dataHref)}>
                  Lihat Data {cfg.name}
                </button>
              </div>

              {running && (
                <>
                  <div className="prog">
                    <i style={{ width: ((scan + 1) / STEPS.length) * 100 + "%" }} />
                  </div>
                  <div className="steps">{STEPS[scan]}…</div>
                </>
              )}

              {err && (
                <div className="alert err" role="alert">
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v6M12 16.5h.01" />
                  </svg>
                  <span>
                    <strong>Scanning gagal.</strong> Penyebab dan aturan error belum
                    ditentukan tim. Ini hanya contoh tampilan error.
                  </span>
                </div>
              )}

              <div className="acts">
                <button
                  className="btn"
                  style={{ fontSize: 13 }}
                  onClick={() => setErr(!err)}
                >
                  Lihat contoh tampilan error
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <h1>Hasil scanning {cfg.name}</h1>
            <p className="sub">
              Ringkasan untuk file <strong>{file?.name}</strong>.
            </p>

            <div className="card glass">
              <div className="note">
                <span>
                  <strong>Data lama tidak ditimpa.</strong> Site ID yang sudah ada
                  dilewati, termasuk yang sudah diedit manual.
                </span>
                <span
                  className="tag"
                  title="Angka dan Site ID di sini adalah contoh — bukan data real"
                >
                  Data contoh
                </span>
              </div>

              <div className="sum">
                <div>
                  <span className="badge b-baru">Data baru</span>
                  <b>{cfg.nw.length}</b>dimasukkan ke tabel
                </div>
                <div>
                  <span className="badge b-skip">Dilewati</span>
                  <b>{cfg.skip.length}</b>Site ID sudah ada
                </div>
                {cfg.showProtected && (
                  <div>
                    <span className="badge b-edit">Terlindungi</span>
                    <b>{protectedCount}</b>sudah diedit manual
                  </div>
                )}
              </div>

              <div className="tabs">
                <button className={tab === "new" ? "on" : ""} onClick={() => setTab("new")}>
                  Data baru
                </button>
                <button className={tab === "skip" ? "on" : ""} onClick={() => setTab("skip")}>
                  Dilewati
                </button>
              </div>

              <div className="tw" style={{ minHeight: 0 }}>
                <table>
                  <thead>
                    <tr>
                      <th>{cfg.keyLabel}</th>
                      <th>{cfg.secondLabel}</th>
                      <th>Hasil</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tab === "new"
                      ? cfg.nw.map((x) => (
                          <tr key={x[0]}>
                            <td className="id">{x[0]}</td>
                            <td>{x[1] || "—"}</td>
                            <td>
                              <span className="badge b-baru">Dimasukkan</span>
                            </td>
                          </tr>
                        ))
                      : cfg.skip.map((s) => (
                          <tr key={s.id}>
                            <td className="id">{s.id}</td>
                            <td>{s.second || "—"}</td>
                            <td>
                              {s.protected ? (
                                <span className="badge b-edit">
                                  Dilewati — editan terlindungi
                                </span>
                              ) : (
                                <span className="badge b-skip">Dilewati — sudah ada</span>
                              )}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>

              <div className="acts" style={{ marginTop: 16 }}>
                <button className="btn p" onClick={() => router.push(cfg.dataHref)}>
                  Lihat di Data {cfg.name}
                </button>
                <button
                  className="btn dl"
                  onClick={() =>
                    toast("Simulasi: data sesuai filter akan diunduh. Format file belum ditentukan.")
                  }
                >
                  Download
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    clearFile();
                    setView("up");
                  }}
                >
                  Upload file lain
                </button>
              </div>
            </div>
          </div>
        )}

        <div className={"toast" + (toastOn ? " show" : "")} role="status">
          {toastMsg}
        </div>
      </div>
    </DashboardLayout>
  );
}