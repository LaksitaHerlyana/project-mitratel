export type Role = "USER" | "ADMIN" | "SUPERADMIN";

export type AuthUser = {
  id: number;
  fullName: string;
  email: string;
  role: Role;
};

export type LoginResponse = {
  message: string;
  accessToken: string;
  user: AuthUser;
};

export type Paged<T> = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: T[];
};

/* Bentuk data dari backend (nilai enum berupa nama, mis. "CONTINUE_MKT") */
export type SiteData = {
  id: number;
  mkt: string | null;
  sow: string | null;
  mktStatus: string | null;
  statusPid: string | null;
  pid: string | null;
  pidYear: string | null;
  portofolio: string | null;
  region: string | null;
  siteId: string;
  siteName: string | null;
  progressProject: string | null;
  statusIoms: string | null;
  remarks: string | null;
  statusPo: string | null;
  nomorPo: string | null;
  long: string | null;
  lat: string | null;
  capexBatch: string | null;
  sowEquipment: string | null;
  updateInfraType: string | null;
  towerProvider: string | null;
  origin?: string; // hanya ada kalau backend memakai pilihan A
};

export type WorkOrder = {
  id: number;
  bulan: string | null;
  customerTable: string | null;
  tgEtg: string | null;
  batch: string | null;
  sowKom: string | null;
  name: string | null;
  woReleaseDate: string | null;
  salesOrder: string | null;
  projectId: string | null;
  pidReference: string | null;
  oldSiteId: string | null;
  siteIdTenant: string | null;
  siteNameTenant: string | null;
  daerah: string | null;
  area: string | null;
  districtOrCity: string | null;
  province: string | null;
  productScope: string | null;
  scopeTable: string | null;
  catalogTable: string | null;
  deploymentStatus: string | null;
  detailDeployment: string | null;
  iomsStatus: string | null;
  origin?: string;
};

export type ImportResult = {
  sheet?: string;
  imported: number;
  skipped: number;
  duplicatesAlreadyInDatabase?: number;
  details?: { row: number; reason: string }[];
  message?: string;
};