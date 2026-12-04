export const ENUMS: Record<string, Record<string, string>> = {
  MktStatus: {
    CONTINUE_MKT: "CONTINUE MKT",
    DROP_MKT: "DROP MKT",
    CONTINUE_NON_MKT: "CONTINUE - NON MKT",
  },
  SowStatus: {
    BATCH_1_2026: "Batch#1 2026",
    BATCH_2_2026: "Batch#2 2026",
    BATCH_3_2026: "Batch#3 2026",
    RECOVERY: "RECOVERY",
    REFINEMENT: "REFINEMENT",
    RESCOPING: "RESCOPING",
  },
  StatusPid: {
    NO_NEED: "no need",
    PID_RELEASED: "pid released",
    NY_WO: "ny wo",
  },
  PidYear: {
    YEAR_2023: "2023",
    YEAR_2025: "2025",
    YEAR_2026: "2026",
    NO: "NO",
    NY: "NY",
  },
  Portofolio: { B2S: "B2S", COLO: "COLO" },
  Region: {
    R05_JAWA_TENGAH: "R05 Jawa Tengah",
    R06_JAWA_TIMUR: "R06 Jawa Timur",
    R07_BALINUSRA: "R07 Bali Nusra",
    R05_JAWA_TENGAH_ALT: "R05JAWA TENGAH",
    R06_JAWA_TIMUR_ALT: "R06JAWA TIMUR",
  },
  ProgressProject: {
    PRG_03_SIS_SES: "03. SIS/SES",
    PRG_04_SITAC: "04. SITAC",
    PRG_05_RFC: "05. RFC",
    PRG_06_CME: "06. CME",
    PRG_07_SRFI: "07. SRFI",
    PRG_08_RFI: "08. RFI",
    PRG_11_DROP: "11 -Drop",
    PRG_1_BAST_BAUF: "1-BAST/BAUF",
    PRG_1_BAST_BAUST: "1-BAST/BAUST",
    PRG_2_RFI: "2-RFI",
    PRG_4_CME: "4-CME",
    PRG_6_SITAC: "6-SITAC",
    CME: "CME",
    DROP: "Drop",
    RFI: "RFI",
    SITAC: "SITAC",
    NA: "#N/A",
  },
  StatusIoms: {
    IOMS_1_DRM: "1. DRM Manual",
    IOMS_10_DROP: "10. Drop",
    IOMS_11_NONEED: "11. No Need",
    IOMS_2_EDRM: "2. e-DRM",
    IOMS_3_ERFC: "3. e-RFC",
    IOMS_4_ERFI: "4. e-RFI",
    IOMS_5_EBOQ: "5. e-BOQ & e-BAPWPP",
    IOMS_7_BAUT: "7. BAUT",
    IOMS_8_BAST: "BAST",
    IOMS_9_INVOICE: "9. Invoice",
  },
  StatusPo: {
    NY_PO: "NY PO",
    PO_RELEASED: "PO released",
    NO_NEED: "NO NEED",
  },
  UpdateInfraType: {
    B2S: "B2S",
    ONE_LEG: "One Leg",
    EASY_POLE: "Easy Pole",
    COLLO_TP: "Collo TP",
  },
  CapexBatch: {
    ACCELERATION_SUPPORT_RESCOPING: "Acceleration Support Rescoping HBTS",
    OPEX_NEW_INFRA_B1_2025: "OPEX RAN New Infra Batch1 2025",
    OPEX_NEW_INFRA_B1_2026: "OPEX RAN New Infra Batch1 2026",
    OPEX_NEW_INFRA_B2_2026: "OPEX RAN New Infra Batch2 2026",
    OPEX_NEW_INFRA_B3_2026: "OPEX RAN New Infra Batch3 2026",
    OPEX_RENEWAL_2026_2027: "OPEX RAN Renewal 2026-2027",
    OPEX_RELOCATION_2026: "OPEX RAN Site Relocation 2026",
  },
  SowEquipment: {
    ADD_SECTOR_1800_2T2R: "EQP Add Sector LTE 1800 2T2R",
    ADD_SECTOR_1800_4T4R: "EQP Add Sector LTE 1800 4T4R",
    ADD_SECTOR_900_2T2R: "EQP Add Sector LTE 900 2T2R",
    ENODEB_RELOCATION: "EQP eNode B Relocation Service",
    NEW_NE_4G_1800_20MHZ: "EQP New NE 4G LTE 1800 20 Mhz",
    NEW_NE_4G_700_10MHZ: "EQP New NE 4G LTE 700 10 MHz",
    NEW_NE_4G_700_10MHZ_4T4R: "EQP New NE 4G LTE 700 10 Mhz 4T4R",
    NEW_NE_4G_900_10MHZ: "EQP New NE 4G LTE 900 10 Mhz tambahan",
  },

  /* Work Order */
  Bulan: {
    JANUARI: "01. Januari",
    FEBRUARI: "02. Februari",
    MARET: "03. Maret",
    APRIL: "04. April",
    MEI: "05. Mei",
    JUNI: "06. Juni",
    JULI: "07. Juli",
    AGUSTUS: "08. Agustus",
    SEPTEMBER: "09. September",
    OKTOBER: "10. Oktober",
    NOVEMBER: "11. November",
    DESEMBER: "12. Desember",
  },
  CustomerTable: {
    XL: "XL",
    Tsel: "Tsel",
    Telkom: "Telkom",
    Surge: "Surge",
    Others: "Others",
    MyRep: "MyRep",
    IoH: "IoH",
  },
  SOWKOM: {
    B2S: "B2S",
    COLO: "COLO",
    COLLO_TP: "Collo TP",
    EASY_POLE: "Easy Pole",
    ONE_LEG: "One Leg",
  },
  Daerah: {
    JAWA_TENGAH: "Jawa Tengah",
    JAWA_TIMUR: "Jawa Timur",
    BALINUSRA: "Balinusra",
  },
  Province: {
    PROVINSI_JAWA_TENGAH: "Provinsi Jawa Tengah",
    PROVINSI_JAWA_TIMUR: "Provinsi Jawa Timur",
    PROVINSI_BALI: "Provinsi Bali",
    DI_YOGYAKARTA: "DI Yogyakarta",
    PROVINSI_NTB: "Provinsi Nusa Tengara Barat",
    PROVINSI_NTT: "Provinsi Nusa Tengara Timur",
  },
  ScopeTable: {
    NEWBS2S: "New B2S",
    NEWCOLO: "New Colo",
    NEWRESELLER: "New Reseller",
    RELOCATION: "Relocation",
    SOLUSION: "Solution",
    NEW_RING: "New Ring",
    NEW_SPAN: "new span",
    NOT_PAID_SERVICE: "Not Paid Service",
    OTC: "OTC",
    PAID_SERVICE: "Paid Service",
    POWER_TO_TOWER: "Power To Tower - Recurring",
    SEWA_LAHAN: "Sewa Lahan",
    SPS: "SPS",
    ACCESS_FO_TO_SITE: "Access FO to Site",
    FTTH: "FTTH",
    FTTT: "FTTT",
    INSERT_RING: "insert ring",
    INSERT_SITE: "Insert Site",
    INSERT_SPAN: "insert span",
  },
  CatalogTable: { B2S: "B2S", COLO: "COLO", RESELLER: "RESELLER" },
};

/* nama enum -> label (untuk ditampilkan) */
export function enumLabel(type: string, key?: string | null): string {
  if (!key) return "";
  return ENUMS[type]?.[key] ?? key;
}

/* label -> nama enum (untuk dikirim ke backend) */
export function enumKey(type: string, label: string): string | null {
  if (!label) return null;
  const hit = Object.entries(ENUMS[type] ?? {}).find(([, l]) => l === label);
  return hit ? hit[0] : null;
}

/* daftar label untuk isi dropdown */
export function enumLabels(type: string): string[] {
  return Object.values(ENUMS[type] ?? {});
}   