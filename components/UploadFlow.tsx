"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { api, ApiError } from "@/lib/api";

// ============================================================================
// 1. HELPER NORMALIZER EXCEL (TERINTEGRASI LANGSUNG)
// ============================================================================

const MKT_ALIASES: Record<string, string[]> = {
  MKT: ["mkt", "no mkt", "mkt id"],
  SOW: ["sow", "scope of work"],
  "MKT Status": ["mkt status", "mkt_status", "status mkt"],
  "Status PID": ["status pid", "status_pid", "pid status"],
  PID: ["pid", "project id"],
  "PID Year": ["pid year", "pid_year", "tahun pid"],
  PORTOFOLIO: ["portofolio", "portfolio"],
  region: ["region", "regional", "area", "wilayah"],
  site_id: ["site_id", "site id", "siteid", "id site", "tower id"],
  site_name: ["site_name", "site name", "sitename", "nama site"],
  "Progress Project": ["progress project", "progress_project", "progress"],
  "Status IOMS": ["status ioms", "status_ioms", "ioms status"],
  Remarks: ["remarks", "remark", "keterangan", "catatan"],
  "Status PO": ["status po", "status_po", "po status"],
  PO: ["po", "nomor po", "nomor_po", "no po", "po number"],
  capex_batch: ["capex_batch", "capex batch", "batch capex"],
  sow_equipment: ["sow_equipment", "sow equipment", "equipment"],
  update_infra_type: ["update_infra_type", "update infra type", "infra type"],
  tower_provider: ["tower_provider", "tower provider", "tp"],
};

const WO_ALIASES: Record<string, string[]> = {
  Bulan: ["bulan", "month"],
  "Customer Table": ["customer table", "customer_table", "customertable", "customer", "operator"],
  "TG / ETG": ["tg / etg", "tg_etg", "tg etg", "tg/etg"],
  Batch: ["batch"],
  "SOW KOM": ["sow kom", "sow_kom", "sowkom"],
  Name: ["name", "nama"],
  "WO Release Date": ["wo release date", "wo_release_date", "release date", "tanggal wo"],
  "Sales Order": ["sales order", "sales_order", "so"],
  "Project ID": ["project id", "project_id", "pid"],
  "PID Reference": ["pid reference", "pid_reference", "pid ref"],
  "Old Site ID": ["old site id", "old_site_id", "old site"],
  "Site ID Tenant": ["site id tenant", "site_id_tenant", "site id", "site_id"],
  "Site Name Tenant": ["site name tenant", "site_name_tenant", "site name", "site_name"],
  Region: ["daerah", "region", "regional"],
  Area: ["area"],
  "District or City": ["district or city", "district_or_city", "kota", "kabupaten", "city"],
  Province: ["province", "provinsi"],
  "Product Scope": ["product scope", "product_scope"],
  "Scope Table": ["scope table", "scope_table", "scope"],
  "Catalog Table": ["catalog table", "catalog_table", "catalog"],
  "Deployment Status": ["deployment status", "deployment_status"],
  "Detail Deployment": ["detail deployment", "detail_deployment"],
  "IOMS Status": ["ioms status", "status ioms", "status_ioms"],
};

function normalizeText(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/\u00A0/g, " ")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function matchHeader(
  rawHeader: unknown,
  aliasesMap: Record<string, string[]>
): string | null {
  const norm = normalizeText(rawHeader);
  if (!norm) return null;

  for (const [targetHeader, aliases] of Object.entries(aliasesMap)) {
    if (
      norm === normalizeText(targetHeader) ||
      aliases.some((a) => normalizeText(a) === norm)
    ) {
      return targetHeader;
    }
  }
  return null;
}

function cleanCellValue(val: unknown): string | number | boolean {
  if (val === null || val === undefined) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "number") return Number.isFinite(val) ? val : "";
  if (typeof val === "boolean") return val;

  return String(val)
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isSkippableRow(rowObj: Record<string, unknown>): boolean {
  const values = Object.values(rowObj).filter(
    (v) => v !== "" && v !== null && v !== undefined
  );
  if (values.length === 0) return true;

  const firstVal = String(values[0]).toLowerCase();
  if (/^(sub\s*total|grand\s*total|total)\b/.test(firstVal)) {
    return true;
  }
  return false;
}

async function normalizeExcelFile(
  rawFile: File,
  kind?: "mkt" | "wo"
): Promise<{ file: File; sheetUsed: string }> {
  const buffer = await rawFile.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });

  if (!workbook.SheetNames.length) {
    throw new Error("File Excel tidak memiliki sheet.");
  }

  const activeAliases =
    kind === "mkt"
      ? MKT_ALIASES
      : kind === "wo"
      ? WO_ALIASES
      : { ...MKT_ALIASES, ...WO_ALIASES };

  let bestSheetName = "";
  let bestHeaderRowIdx = -1;
  let bestScore = 0;
  let bestMatrix: unknown[][] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: false,
    });

    const scanLimit = Math.min(matrix.length, 30);
    for (let r = 0; r < scanLimit; r++) {
      const row = matrix[r] || [];
      const matched = new Set<string>();

      for (const cell of row) {
        const mapped = matchHeader(cell, activeAliases);
        if (mapped) matched.add(mapped);
      }

      if (matched.size > bestScore) {
        bestScore = matched.size;
        bestSheetName = sheetName;
        bestHeaderRowIdx = r;
        bestMatrix = matrix;
      }
    }
  }

  if (!bestSheetName || bestHeaderRowIdx === -1 || bestScore < 2) {
    throw new Error(
      `Header kolom yang valid tidak ditemukan di semua sheet (${workbook.SheetNames.join(", ")}).`
    );
  }

  const rawHeaderRow = bestMatrix[bestHeaderRowIdx] || [];
  const columnMapping: { colIndex: number; targetField: string }[] = [];

  rawHeaderRow.forEach((cell, colIndex) => {
    const mappedField = matchHeader(cell, activeAliases);
    if (
      mappedField &&
      !columnMapping.some((item) => item.targetField === mappedField)
    ) {
      columnMapping.push({ colIndex, targetField: mappedField });
    }
  });

  const cleanedRows: Record<string, unknown>[] = [];
  for (let r = bestHeaderRowIdx + 1; r < bestMatrix.length; r++) {
    const rawRow = bestMatrix[r] || [];
    const cleanRow: Record<string, unknown> = {};

    for (const { colIndex, targetField } of columnMapping) {
      cleanRow[targetField] = cleanCellValue(rawRow[colIndex]);
    }

    if (!isSkippableRow(cleanRow)) {
      cleanedRows.push(cleanRow);
    }
  }

  if (cleanedRows.length === 0) {
    throw new Error("Tidak ada baris data yang valid di bawah header.");
  }

  const mappedHeaders = columnMapping.map((c) => c.targetField);
  const cleanWorksheet = XLSX.utils.json_to_sheet(cleanedRows, {
    header: mappedHeaders,
  });

  const cleanWorkbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(cleanWorkbook, cleanWorksheet, bestSheetName);

  const xlsxArrayBuffer = XLSX.write(cleanWorkbook, {
    bookType: "xlsx",
    type: "array",
  });

  const baseName = rawFile.name.replace(/\.[^/.]+$/, "");
  const cleanFile = new File([xlsxArrayBuffer], `${baseName}_clean.xlsx`, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  return { file: cleanFile, sheetUsed: bestSheetName };
}

// ============================================================================
// 2. KOMPONEN UPLOAD FLOW TERHUBUNG KE BACKEND
// ============================================================================

export type UploadConfig = {
  kind: "mkt" | "wo";
  endpoint: string; // "/site-data/import" | "/data-wo/import"
  name: string; // "MKT" | "Work Order"
  group: string; // teks breadcrumb
  dataHref: string; // halaman data
  keyLabel: string; // kolom kunci
  secondLabel: string; // kolom kedua di tabel hasil
  showProtected?: boolean;
};

type SkipItem = {
  id: string;
  second: string;
  reason?: string;
  protected?: boolean;
};

type ScanResult = {
  inserted: [string, string][];
  skipped: SkipItem[];
  insertedCount: number;
  skippedCount: number;
  protectedCount: number;
  sheetUsed: string;
  backendMessage?: string;
};

const STEPS = [
  "Membaca dan menormalisasi file Excel",
  "Memetakan kolom sesuai standar backend",
  "Mengunggah data ke server",
  "Menyimpan data baru dan melewati data lama",
];

function parseBackendResponse(raw: any, sheetUsed: string): ScanResult {
  const data =
    raw?.data && typeof raw.data === "object" && !Array.isArray(raw.data)
      ? raw.data
      : raw ?? {};

  const rawInserted: any[] = Array.isArray(data.inserted)
    ? data.inserted
    : Array.isArray(data.created)
    ? data.created
    : [];

  const inserted: [string, string][] = rawInserted.map((item) => {
    if (Array.isArray(item)) return [String(item[0] ?? ""), String(item[1] ?? "")];
    if (typeof item === "object" && item !== null) {
      const id =
        item.site_id ??
        item.siteId ??
        item.siteIdTenant ??
        item["Site ID Tenant"] ??
        item.id ??
        "-";
      const second =
        item.mkt ??
        item.MKT ??
        item.customerTable ??
        item["Customer Table"] ??
        "";
      return [String(id), String(second)];
    }
    return [String(item), ""];
  });

  // Backend NestJS mengembalikan `skipped: number` dan `details: [{ row, reason }]`
  const rawSkippedList: any[] = Array.isArray(data.skipped)
    ? data.skipped
    : Array.isArray(data.details)
    ? data.details
    : [];

  const skipped: SkipItem[] = rawSkippedList.map((item) => {
    if (typeof item === "object" && item !== null) {
      if ("row" in item && "reason" in item) {
        return {
          id: `Baris ${item.row}`,
          second: String(item.reason ?? ""),
          reason: String(item.reason ?? ""),
          protected: false,
        };
      }
      const id =
        item.site_id ??
        item.siteId ??
        item.siteIdTenant ??
        item["Site ID Tenant"] ??
        item.id ??
        "-";
      const second =
        item.mkt ??
        item.MKT ??
        item.customerTable ??
        item["Customer Table"] ??
        item.reason ??
        "";
      return {
        id: String(id),
        second: String(second),
        reason: item.reason ? String(item.reason) : undefined,
        protected: Boolean(item.protected || item.isProtected || item.manualEdited),
      };
    }
    return { id: String(item), second: "", protected: false };
  });

  const insertedCount =
    typeof data.imported === "number"
      ? data.imported
      : typeof data.insertedCount === "number"
      ? data.insertedCount
      : typeof data.createdCount === "number"
      ? data.createdCount
      : inserted.length;

  const skippedCount =
    typeof data.skipped === "number"
      ? data.skipped
      : typeof data.skippedCount === "number"
      ? data.skippedCount
      : skipped.length;

  const protectedCount =
    typeof data.protectedCount === "number"
      ? data.protectedCount
      : typeof data.duplicatesAlreadyInDatabase === "number"
      ? data.duplicatesAlreadyInDatabase
      : skipped.filter((s) => s.protected).length;

  return {
    inserted,
    skipped,
    insertedCount,
    skippedCount,
    protectedCount,
    sheetUsed: data.sheet || sheetUsed,
    backendMessage: typeof data.message === "string" ? data.message : undefined,
  };
}

export default function UploadFlow({ cfg }: { cfg: UploadConfig }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const [view, setView] = useState<"up" | "res">("up");
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [scan, setScan] = useState<number | null>(null);
  const [errMsg, setErrMsg] = useState<string>("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [tab, setTab] = useState<"new" | "skip">("new");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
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
    setErrMsg("");
  }

  function clearFile() {
    setFile(null);
    setScan(null);
    setErrMsg("");
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function run() {
    if (!file) return;
    setErrMsg("");
    setScan(0);

    let stepIdx = 0;
    timer.current = setInterval(() => {
      stepIdx = Math.min(stepIdx + 1, STEPS.length - 1);
      setScan(stepIdx);
    }, 550);

    try {
      const { file: cleanFile, sheetUsed } = await normalizeExcelFile(file, cfg.kind);

      const response = await api.upload<any>(cfg.endpoint, cleanFile, {
        sheetName: sheetUsed,
      });

      if (timer.current) clearInterval(timer.current);
      setScan(null);

      const parsed = parseBackendResponse(response, sheetUsed);
      setResult(parsed);
      setTab(parsed.insertedCount === 0 && parsed.skippedCount > 0 ? "skip" : "new");
      setView("res");
      toast(`Upload selesai: ${parsed.insertedCount} data baru dimasukkan.`);
    } catch (e) {
      if (timer.current) clearInterval(timer.current);
      setScan(null);
      if (e instanceof ApiError) {
        setErrMsg(e.message);
      } else if (e instanceof Error) {
        setErrMsg(e.message);
      } else {
        setErrMsg("Terjadi kesalahan saat memproses atau mengunggah file Excel.");
      }
    }
  }

  function onDownloadReport() {
    if (!result) return;
    const rows: string[][] = [
      [cfg.keyLabel, cfg.secondLabel, "Hasil"],
      ...result.inserted.map((x) => [x[0], x[1] || "", "Dimasukkan"]),
      ...result.skipped.map((s) => [
        s.id,
        s.second || "",
        s.reason || (s.protected ? "Dilewati — editan terlindungi" : "Dilewati — sudah ada"),
      ]),
    ];

    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hasil-upload-${cfg.kind}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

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
                  <button
                    type="button"
                    className="btn"
                    onClick={() => inputRef.current?.click()}
                  >
                    Pilih file
                  </button>
                  <p className="ph" style={{ fontSize: 13 }}>
                    Format file yang didukung: .xlsx, .xls, .csv
                  </p>
                </div>
              ) : (
                <div className="fileinfo">
                  <span>{file.name}</span>
                  <span className="ph">{(file.size / 1024).toFixed(1)} KB</span>
                  <span className="grow" />
                  <button
                    type="button"
                    className="btn"
                    disabled={running}
                    onClick={clearFile}
                  >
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
                <button
                  type="button"
                  className="btn p"
                  disabled={!file || running}
                  onClick={run}
                >
                  {running ? "Memproses…" : "Proses scanning"}
                </button>
                <span className="ph">{file ? "" : "Pilih file dulu."}</span>
                <span className="grow" />
                <button
                  type="button"
                  className="btn"
                  onClick={() => router.push(cfg.dataHref)}
                >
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

              {errMsg && (
                <div className="alert err" role="alert">
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v6M12 16.5h.01" />
                  </svg>
                  <span>
                    <strong>Upload gagal.</strong> {errMsg}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          result && (
            <div>
              <h1>Hasil scanning {cfg.name}</h1>
              <p className="sub">
                Ringkasan untuk file <strong>{file?.name}</strong> (Sheet:{" "}
                <strong>{result.sheetUsed}</strong>).
              </p>

              <div className="card glass">
                <div className="note">
                  <span>
                    <strong>Data lama tidak ditimpa.</strong> Site ID yang sudah ada
                    dilewati, termasuk yang sudah diedit manual.
                  </span>
                </div>

                {result.backendMessage && (
                  <div className="alert err" role="alert" style={{ marginTop: 12 }}>
                    <span>{result.backendMessage}</span>
                  </div>
                )}

                <div className="sum">
                  <div>
                    <span className="badge b-baru">Data baru</span>
                    <b>{result.insertedCount}</b>dimasukkan ke tabel
                  </div>
                  <div>
                    <span className="badge b-skip">Dilewati</span>
                    <b>{result.skippedCount}</b>baris dilewati / duplikat
                  </div>
                  {cfg.showProtected && (
                    <div>
                      <span className="badge b-edit">Duplikat DB</span>
                      <b>{result.protectedCount}</b>Site ID sudah ada di DB
                    </div>
                  )}
                </div>

                <div className="tabs">
                  <button
                    type="button"
                    className={tab === "new" ? "on" : ""}
                    onClick={() => setTab("new")}
                  >
                    Data baru ({result.insertedCount})
                  </button>
                  <button
                    type="button"
                    className={tab === "skip" ? "on" : ""}
                    onClick={() => setTab("skip")}
                  >
                    Dilewati ({result.skippedCount})
                  </button>
                </div>

                <div className="tw" style={{ minHeight: 0 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>{tab === "skip" ? "Baris / ID" : cfg.keyLabel}</th>
                        <th>{tab === "skip" ? "Keterangan / Alasan" : cfg.secondLabel}</th>
                        <th>Hasil</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tab === "new" ? (
                        result.inserted.length > 0 ? (
                          result.inserted.map((x, idx) => (
                            <tr key={`${x[0]}-${idx}`}>
                              <td className="id">{x[0]}</td>
                              <td>{x[1] || "—"}</td>
                              <td>
                                <span className="badge b-baru">Dimasukkan</span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="ph" style={{ textAlign: "center" }}>
                              {result.insertedCount > 0
                                ? `${result.insertedCount} data berhasil dimasukkan ke database. Klik "Lihat di Data ${cfg.name}" untuk melihat hasilnya.`
                                : "Tidak ada data baru yang dimasukkan."}
                            </td>
                          </tr>
                        )
                      ) : result.skipped.length > 0 ? (
                        result.skipped.map((s, idx) => (
                          <tr key={`${s.id}-${idx}`}>
                            <td className="id">{s.id}</td>
                            <td>{s.second || "—"}</td>
                            <td>
                              {s.protected ? (
                                <span className="badge b-edit">
                                  Dilewati — editan terlindungi
                                </span>
                              ) : (
                                <span className="badge b-skip">
                                  {s.reason ? `Dilewati — ${s.reason}` : "Dilewati"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="ph" style={{ textAlign: "center" }}>
                            {result.skippedCount > 0
                              ? `${result.skippedCount} data dilewati karena sudah ada di database.`
                              : "Tidak ada data yang dilewati."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="acts" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn p"
                    onClick={() => router.push(cfg.dataHref)}
                  >
                    Lihat di Data {cfg.name}
                  </button>
                  <button type="button" className="btn dl" onClick={onDownloadReport}>
                    Download
                  </button>
                  <button
                    type="button"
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
          )
        )}

        <div className={"toast" + (toastOn ? " show" : "")} role="status">
          {toastMsg}
        </div>
      </div>
    </DashboardLayout>
  );
}