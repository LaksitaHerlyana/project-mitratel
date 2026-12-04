import { enumKey, enumLabel } from "./labels";

export type Col = {
  label: string; // judul kolom di tabel (seperti prototype)
  field: string; // nama field di backend
  kind?: "text" | "enum" | "date";
  enumType?: string; // nama enum di ENUMS (kalau kind = "enum")
};

export type Row = {
  id: number; // id database, dipakai untuk PUT /:id
  origin?: string;
  v: Record<string, string>; // nilai per kolom, kuncinya = label
};

export const MKT_KEY = "site_id";
export const WO_KEY = "Site ID Tenant";

export const MKT_COLS: Col[] = [
  { label: "MKT", field: "mkt" },
  { label: "SOW", field: "sow", kind: "enum", enumType: "SowStatus" },
  { label: "MKT Status", field: "mktStatus", kind: "enum", enumType: "MktStatus" },
  { label: "Status PID", field: "statusPid", kind: "enum", enumType: "StatusPid" },
  { label: "PID", field: "pid" },
  { label: "PID Year", field: "pidYear", kind: "enum", enumType: "PidYear" },
  { label: "PORTOFOLIO", field: "portofolio", kind: "enum", enumType: "Portofolio" },
  { label: "region", field: "region", kind: "enum", enumType: "Region" },
  { label: "site_id", field: "siteId" },
  { label: "site_name", field: "siteName" },
  { label: "Progress Project", field: "progressProject", kind: "enum", enumType: "ProgressProject" },
  { label: "Status IOMS", field: "statusIoms", kind: "enum", enumType: "StatusIoms" },
  { label: "Remarks", field: "remarks" },
  { label: "Status PO", field: "statusPo", kind: "enum", enumType: "StatusPo" },
  { label: "PO", field: "nomorPo" },
  { label: "capex_batch", field: "capexBatch", kind: "enum", enumType: "CapexBatch" },
  { label: "sow_equipment", field: "sowEquipment", kind: "enum", enumType: "SowEquipment" },
  { label: "update_infra_type", field: "updateInfraType", kind: "enum", enumType: "UpdateInfraType" },
  { label: "tower_provider", field: "towerProvider" },
];

export const WO_COLS: Col[] = [
  { label: "Bulan", field: "bulan", kind: "enum", enumType: "Bulan" },
  { label: "Customer Table", field: "customerTable", kind: "enum", enumType: "CustomerTable" },
  { label: "TG / ETG", field: "tgEtg" },
  { label: "Batch", field: "batch" },
  { label: "SOW KOM", field: "sowKom", kind: "enum", enumType: "SOWKOM" },
  { label: "Name", field: "name" },
  { label: "WO Release Date", field: "woReleaseDate", kind: "date" },
  { label: "Sales Order", field: "salesOrder" },
  { label: "Project ID", field: "projectId" },
  { label: "PID Reference", field: "pidReference" },
  { label: "Old Site ID", field: "oldSiteId" },
  { label: "Site ID Tenant", field: "siteIdTenant" },
  { label: "Site Name Tenant", field: "siteNameTenant" },
  { label: "Region", field: "daerah", kind: "enum", enumType: "Daerah" },
  { label: "Area", field: "area" },
  { label: "District or City", field: "districtOrCity" },
  { label: "Province", field: "province", kind: "enum", enumType: "Province" },
  { label: "Product Scope", field: "productScope" },
  { label: "Scope Table", field: "scopeTable", kind: "enum", enumType: "ScopeTable" },
  { label: "Catalog Table", field: "catalogTable", kind: "enum", enumType: "CatalogTable" },
  { label: "Deployment Status", field: "deploymentStatus" },
  { label: "Detail Deployment", field: "detailDeployment" },
  { label: "IOMS Status", field: "iomsStatus" },
];

/* Data dari backend -> baris untuk tabel */
export function toRow(cols: Col[], rec: Record<string, any>): Row {
  const v: Record<string, string> = {};
  for (const c of cols) {
    const raw = rec[c.field];
    if (raw === null || raw === undefined) v[c.label] = "";
    else if (c.kind === "enum") v[c.label] = enumLabel(c.enumType!, String(raw));
    else if (c.kind === "date") v[c.label] = String(raw).slice(0, 10);
    else v[c.label] = String(raw);
  }
  return { id: rec.id, origin: rec.origin, v };
}

/* Isian form -> data untuk PUT. `only` = daftar kolom yang berubah. */
export function toPayload(
  cols: Col[],
  v: Record<string, string>,
  only?: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const c of cols) {
    if (only && !only.includes(c.label)) continue;
    const val = (v[c.label] ?? "").trim();
    if (!val) out[c.field] = null;
    else if (c.kind === "enum") out[c.field] = enumKey(c.enumType!, val);
    else if (c.kind === "date") out[c.field] = `${val}T00:00:00.000Z`;
    else out[c.field] = val;
  }
  return out;
}