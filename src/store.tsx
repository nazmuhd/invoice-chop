import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type {
  Backup,
  Client,
  EInvoiceStatus,
  InvoiceDoc,
  LineItem,
  PaymentStatus,
  Profile,
  SavedClient,
  SavedInvoice,
  StampDesign,
} from "./types";
import {
  invoiceTotals,
  makeId,
  nextInvoiceNumber,
  todayISO,
  addDays,
} from "./lib/format";
import {
  DEFAULT_CLASSIFICATION,
  DEFAULT_TAX_TYPE,
  isClassificationCode,
  isTaxTypeCode,
  EINVOICE_STATUSES,
  BUYER_TYPES,
} from "./lib/einvoice";
import { isSignatureFont } from "./lib/signature";
import {
  dataUrlToBlob,
  imageRefToDataUrl,
  putImage,
} from "./lib/imageStore";
import { loadJson, loadProfile, saveJson, STORAGE_KEYS } from "./lib/storage";

const DEFAULT_PROFILE: Profile = {
  entityType: "sdnbhd",
  name: "ACME TECHNOLOGIES SDN. BHD.",
  regLabel: "Co. Reg. No.:",
  regLabelCustom: "",
  regNumber: "202301234567 (1234567-X)",
  tin: "C25849201090",
  sst: "W10-2308-32000145",
  msic: "62010",
  businessActivity: "Information technology service activities",
  address1: "No. 12, Jalan Teknologi 3/5, Kota Damansara,",
  address2: "47810 Petaling Jaya, Selangor, Malaysia",
  city: "Petaling Jaya",
  postcode: "47810",
  state: "Selangor",
  countryCode: "MYS",
  phone: "+603-7728 1234",
  email: "billing@acmetech.com.my",
  bankName: "Maybank Islamic Berhad",
  bankAccount: "5641 2890 4412",
  bankHolder: "ACME TECHNOLOGIES SDN. BHD.",
  logo: null,
};

const DEFAULT_STAMP: StampDesign = {
  shape: "rect",
  sizeIndex: 1,
  ink: "#1e3a8a",
  borderStyle: "double",
  distress: 20,
  angle: -2,
  autoCaps: true,
  endorsement: "",
  endorsementCustom: "",
  showSignLine: false,
  showContactLine: true,
  nameSize: 9,
  nameGap: 3,
  icon: "★",
  centerMode: "reg",
  centerText: "KUALA LUMPUR | MALAYSIA",
};

const DEFAULT_CLIENT: Client = {
  name: "GLOBAL VENTURES MALAYSIA SDN. BHD.",
  reg: "201901004321",
  address1: "Level 24, Menara Maxis, Kuala Lumpur City Centre",
  address2: "",
  pic: "Accounts Payable / Encik Ahmad",
  type: "business",
  tin: "C2019010043210",
  sst: "W10-2308-32000199",
  phone: "+603-2380 8888",
  email: "ap@globalventures.com.my",
  city: "Kuala Lumpur",
  postcode: "50088",
  state: "Kuala Lumpur",
  countryCode: "MYS",
};

const BLANK_PROFILE: Profile = {
  entityType: "sdnbhd",
  name: "",
  regLabel: "Co. Reg. No.:",
  regLabelCustom: "",
  regNumber: "",
  tin: "",
  sst: "",
  msic: "",
  businessActivity: "",
  address1: "",
  address2: "",
  city: "",
  postcode: "",
  state: "",
  countryCode: "MYS",
  phone: "",
  email: "",
  bankName: "",
  bankAccount: "",
  bankHolder: "",
  logo: null,
};

const BLANK_CLIENT: Client = {
  name: "",
  reg: "",
  address1: "",
  address2: "",
  pic: "",
  type: "business",
  tin: "",
  sst: "",
  phone: "",
  email: "",
  city: "",
  postcode: "",
  state: "",
  countryCode: "MYS",
};

export function createDefaultDoc(): InvoiceDoc {
  const issueDate = todayISO();
  return {
    docTitle: "INVOICE",
    number: "INV-2026-001",
    currency: "RM",
    issueDate,
    dueDate: addDays(issueDate, 30),
    terms: "Net 30 Days",
    poNumber: "PO-GV-2026-119",
    client: { ...DEFAULT_CLIENT },
    items: [
      {
        id: makeId(),
        desc: "Cloud Architecture & Enterprise Migration Advisory",
        qty: 1,
        price: 6500,
        classification: DEFAULT_CLASSIFICATION,
        taxType: DEFAULT_TAX_TYPE,
      },
      {
        id: makeId(),
        desc: "Custom API Integration & Security Hardening (Monthly Retainer)",
        qty: 2,
        price: 1250,
        classification: DEFAULT_CLASSIFICATION,
        taxType: DEFAULT_TAX_TYPE,
      },
    ],
    sstRate: 8,
    discount: 0,
    shipping: 0,
    theme: "#1e3a8a",
    useStamp: true,
    notes:
      "1. All cheques should be crossed and made payable to ACME TECHNOLOGIES SDN. BHD.\n2. Please email payment advice to billing@acmetech.com.my quoting the invoice number.",
    invoiceTypeCode: "01",
    originalInvoice: "",
    exchangeRate: 1,
    billingFrequency: "Not Applicable",
    billingPeriodStart: "",
    billingPeriodEnd: "",
    paymentMode: "Bank Transfer",
    consolidated: false,
    taxExemptionDetails: "",
    taxExemptAmount: 0,
    eInvoiceStatus: "draft",
    irn: "",
    validationLink: "",
    validatedAt: "",
    paymentStatus: "unpaid",
    paidBasis: "amount",
    paidPercent: 0,
    amountPaid: 0,
    paymentDate: "",
    signature: {
      mode: "none",
      name: "",
      font: "great-vibes",
      image: null,
    },
  };
}

function createBlankDoc(): InvoiceDoc {
  const base = createDefaultDoc();
  return {
    ...base,
    number: `INV-${new Date().getFullYear()}-001`,
    client: { ...BLANK_CLIENT },
    items: [
      {
        id: makeId(),
        desc: "",
        qty: 1,
        price: 0,
        classification: DEFAULT_CLASSIFICATION,
        taxType: "06",
      },
    ],
    sstRate: 0,
    discount: 0,
    shipping: 0,
    useStamp: false,
    notes: "",
    poNumber: "",
    originalInvoice: "",
    billingPeriodStart: "",
    billingPeriodEnd: "",
    taxExemptionDetails: "",
    taxExemptAmount: 0,
    eInvoiceStatus: "draft",
    irn: "",
    validationLink: "",
    validatedAt: "",
    paymentStatus: "unpaid",
    amountPaid: 0,
    paymentDate: "",
  };
}

function normalizeDoc(raw: Partial<InvoiceDoc> | null | undefined): InvoiceDoc {
  const base = createDefaultDoc();
  if (!raw || typeof raw !== "object") return base;
  const rawClient =
    raw.client && typeof raw.client === "object" ? raw.client : ({} as Client);
  const legacyClientAddress =
    typeof (rawClient as unknown as { address?: unknown }).address === "string"
      ? (rawClient as unknown as { address: string }).address
      : "";
  const legacyClientLines = legacyClientAddress.split("\n");
  const buyerTypes = BUYER_TYPES.map((item) => item.value);
  const invoiceTypes = ["01", "02", "03", "04"];
  const statuses = EINVOICE_STATUSES.map((item) => item.value);
  const paymentStatuses: PaymentStatus[] = ["unpaid", "partial", "paid"];
  const sstRate = pickNumber(raw.sstRate, base.sstRate, 0, 100);
  const defaultTaxType = sstRate > 0 ? DEFAULT_TAX_TYPE : "06";
  const rawSignature =
    raw.signature && typeof raw.signature === "object" ? raw.signature : null;

  return {
    docTitle: pickString(raw.docTitle, base.docTitle),
    number: pickString(raw.number, base.number),
    currency: pickString(raw.currency, base.currency),
    issueDate: pickString(raw.issueDate, base.issueDate),
    dueDate: pickString(raw.dueDate, base.dueDate),
    terms: pickString(raw.terms, base.terms),
    poNumber: pickString(raw.poNumber, base.poNumber),
    client: {
      name: pickString(rawClient.name, base.client.name),
      reg: pickString(rawClient.reg, base.client.reg),
      address1: pickString(rawClient.address1, legacyClientLines[0] ?? ""),
      address2: pickString(
        rawClient.address2,
        legacyClientLines.slice(1).join(" ") || ""
      ),
      pic: pickString(rawClient.pic, base.client.pic),
      type: buyerTypes.includes(rawClient.type as Client["type"])
        ? (rawClient.type as Client["type"])
        : base.client.type,
      tin: pickString(rawClient.tin, ""),
      sst: pickString(rawClient.sst, ""),
      phone: pickString(rawClient.phone, ""),
      email: pickString(rawClient.email, ""),
      city: pickString(rawClient.city, ""),
      postcode: pickString(rawClient.postcode, ""),
      state: pickString(rawClient.state, ""),
      countryCode: pickString(rawClient.countryCode, ""),
    },
    items: Array.isArray(raw.items)
      ? raw.items.map((item) => {
          const value = (item ?? {}) as Partial<LineItem>;
          return {
            id: pickString(value.id, makeId()),
            desc: pickString(value.desc, ""),
            qty: pickNumber(value.qty, 0, 0),
            price: pickNumber(value.price, 0, 0),
            classification: isClassificationCode(value.classification ?? "")
              ? (value.classification as string)
              : DEFAULT_CLASSIFICATION,
            taxType: isTaxTypeCode(value.taxType ?? "")
              ? (value.taxType as string)
              : defaultTaxType,
          };
        })
      : base.items,
    sstRate,
    discount: pickNumber(raw.discount, 0, 0),
    shipping: pickNumber(raw.shipping, 0, 0),
    theme: pickString(raw.theme, base.theme),
    useStamp: pickBoolean(raw.useStamp, base.useStamp),
    notes: pickString(raw.notes, base.notes),
    invoiceTypeCode: invoiceTypes.includes(raw.invoiceTypeCode ?? "")
      ? (raw.invoiceTypeCode as string)
      : base.invoiceTypeCode,
    originalInvoice: pickString(raw.originalInvoice, base.originalInvoice),
    exchangeRate: pickNumber(raw.exchangeRate, base.exchangeRate, 0) || 1,
    billingFrequency: pickString(raw.billingFrequency, base.billingFrequency),
    billingPeriodStart: pickString(
      raw.billingPeriodStart,
      base.billingPeriodStart
    ),
    billingPeriodEnd: pickString(raw.billingPeriodEnd, base.billingPeriodEnd),
    paymentMode: pickString(raw.paymentMode, base.paymentMode),
    consolidated: pickBoolean(raw.consolidated, base.consolidated),
    taxExemptionDetails: pickString(
      raw.taxExemptionDetails,
      base.taxExemptionDetails
    ),
    taxExemptAmount: pickNumber(raw.taxExemptAmount, 0, 0),
    eInvoiceStatus: statuses.includes(raw.eInvoiceStatus as EInvoiceStatus)
      ? (raw.eInvoiceStatus as EInvoiceStatus)
      : base.eInvoiceStatus,
    irn: pickString(raw.irn, base.irn),
    validationLink: pickString(raw.validationLink, base.validationLink),
    validatedAt: pickString(raw.validatedAt, base.validatedAt),
    paymentStatus: paymentStatuses.includes(
      raw.paymentStatus as PaymentStatus
    )
      ? (raw.paymentStatus as PaymentStatus)
      : base.paymentStatus,
    paidBasis: raw.paidBasis === "percent" ? "percent" : "amount",
    paidPercent: pickNumber(raw.paidPercent, 0, 0, 100),
    amountPaid: pickNumber(raw.amountPaid, 0, 0),
    paymentDate: pickString(raw.paymentDate, base.paymentDate),
    signature: {
      mode:
        rawSignature?.mode === "typed" || rawSignature?.mode === "upload"
          ? rawSignature.mode
          : "none",
      name: pickString(rawSignature?.name, ""),
      font: isSignatureFont(rawSignature?.font ?? "")
        ? (rawSignature?.font as string)
        : "great-vibes",
      image:
        typeof rawSignature?.image === "string" ? rawSignature.image : null,
    },
  };
}

function pickString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function pickNumber(
  value: unknown,
  fallback: number,
  min = -Infinity,
  max = Infinity
): number {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function sanitizeProfile(
  raw: Partial<Profile> | null | undefined,
  base: Profile
): Profile {
  if (!raw || typeof raw !== "object") return base;
  return {
    entityType:
      raw.entityType === "enterprise" || raw.entityType === "sdnbhd"
        ? raw.entityType
        : base.entityType,
    name: pickString(raw.name, base.name),
    regLabel: pickString(raw.regLabel, base.regLabel),
    regLabelCustom: pickString(raw.regLabelCustom, base.regLabelCustom),
    regNumber: pickString(raw.regNumber, base.regNumber),
    tin: pickString(raw.tin, base.tin),
    sst: pickString(raw.sst, base.sst),
    msic: pickString(raw.msic, base.msic),
    businessActivity: pickString(raw.businessActivity, ""),
    address1: pickString(raw.address1, base.address1),
    address2: pickString(raw.address2, base.address2),
    city: pickString(raw.city, ""),
    postcode: pickString(raw.postcode, ""),
    state: pickString(raw.state, ""),
    countryCode: pickString(raw.countryCode, ""),
    phone: pickString(raw.phone, base.phone),
    email: pickString(raw.email, base.email),
    bankName: pickString(raw.bankName, base.bankName),
    bankAccount: pickString(raw.bankAccount, base.bankAccount),
    bankHolder: pickString(raw.bankHolder, base.bankHolder),
    logo:
      typeof raw.logo === "string" || raw.logo === null ? raw.logo : base.logo,
  };
}

function sanitizeStamp(
  raw: Partial<StampDesign> | null | undefined,
  base: StampDesign
): StampDesign {
  if (!raw || typeof raw !== "object") return base;
  const shapes = ["rect", "round", "oval"] as const;
  const borders = ["double", "single", "none"] as const;
  return {
    shape: shapes.includes(raw.shape as (typeof shapes)[number])
      ? (raw.shape as StampDesign["shape"])
      : base.shape,
    sizeIndex: Math.round(
      pickNumber(raw.sizeIndex, base.sizeIndex, 0, 2)
    ),
    ink: /^#[0-9a-fA-F]{6}$/.test(pickString(raw.ink, ""))
      ? (raw.ink as string)
      : base.ink,
    borderStyle: borders.includes(raw.borderStyle as (typeof borders)[number])
      ? (raw.borderStyle as StampDesign["borderStyle"])
      : base.borderStyle,
    distress: pickNumber(raw.distress, base.distress, 0, 60),
    angle: pickNumber(raw.angle, base.angle, -15, 15),
    autoCaps: pickBoolean(raw.autoCaps, base.autoCaps),
    endorsement: pickString(raw.endorsement, base.endorsement),
    endorsementCustom: pickString(
      raw.endorsementCustom,
      base.endorsementCustom
    ),
    showSignLine: pickBoolean(raw.showSignLine, base.showSignLine),
    showContactLine: pickBoolean(raw.showContactLine, base.showContactLine),
    nameSize: pickNumber(raw.nameSize, base.nameSize, 6, 13),
    nameGap: pickNumber(raw.nameGap, base.nameGap, 0, 10),
    icon: pickString(raw.icon, base.icon),
    centerMode: raw.centerMode === "text" ? "text" : "reg",
    centerText: pickString(raw.centerText, base.centerText),
  };
}

function normalizeSaved(raw: unknown): SavedInvoice[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry) => entry && typeof entry === "object")
    .map((entry) => {
      const doc = normalizeDoc((entry as SavedInvoice).doc);
      return {
        id: (entry as SavedInvoice).id || makeId(),
        savedAt: (entry as SavedInvoice).savedAt || new Date().toISOString(),
        number: (entry as SavedInvoice).number || doc.number,
        client: (entry as SavedInvoice).client || doc.client.name,
        total: invoiceTotals(doc).total,
        doc,
      };
    });
}

function normalizeClient(
  raw: Partial<Client> | null | undefined,
  base: Client
): Client {
  if (!raw || typeof raw !== "object") return base;
  const buyerTypes = BUYER_TYPES.map((item) => item.value);
  const legacyAddress =
    typeof (raw as unknown as { address?: unknown }).address === "string"
      ? (raw as unknown as { address: string }).address
      : "";
  const legacyLines = legacyAddress.split("\n");
  return {
    name: pickString(raw.name, base.name),
    reg: pickString(raw.reg, base.reg),
    address1: pickString(raw.address1, legacyLines[0] ?? ""),
    address2: pickString(raw.address2, legacyLines.slice(1).join(" ") || ""),
    pic: pickString(raw.pic, base.pic),
    type: buyerTypes.includes(raw.type as Client["type"])
      ? (raw.type as Client["type"])
      : base.type,
    tin: pickString(raw.tin, base.tin),
    sst: pickString(raw.sst, base.sst),
    phone: pickString(raw.phone, base.phone),
    email: pickString(raw.email, base.email),
    city: pickString(raw.city, ""),
    postcode: pickString(raw.postcode, ""),
    state: pickString(raw.state, ""),
    countryCode: pickString(raw.countryCode, ""),
  };
}

function normalizeClients(raw: unknown): SavedClient[] {
  if (!Array.isArray(raw)) return [];
  const fallback: Client = {
    ...DEFAULT_CLIENT,
    name: "",
    reg: "",
    address1: "",
    address2: "",
    pic: "",
    tin: "",
    sst: "",
    phone: "",
    email: "",
    city: "",
    postcode: "",
    state: "",
    countryCode: "",
  };
  return raw
    .filter((entry) => entry && typeof entry === "object")
    .map((entry) => {
      const value = entry as SavedClient;
      const client = normalizeClient(value.client, fallback);
      return {
        id: value.id || makeId(),
        name: value.name || client.name,
        client,
      };
    })
    .filter((entry) => entry.client.name.trim());
}

function initialProfile(): Profile {
  const raw = loadJson<Partial<Profile> | null>(STORAGE_KEYS.profile, null);
  const stored = sanitizeProfile(raw ?? DEFAULT_PROFILE, DEFAULT_PROFILE);
  try {
    if (localStorage.getItem(STORAGE_KEYS.profile)) return stored;
    const legacy = loadJson<Record<string, unknown> | null>(
      STORAGE_KEYS.legacyProfile,
      null
    );
    if (!legacy) return stored;
    const addressLines = String(legacy.fromAddress ?? "").split("\n");
    return {
      ...stored,
      name: String(legacy.fromName ?? stored.name),
      regNumber: String(legacy.fromSSM ?? stored.regNumber),
      tin: String(legacy.fromTIN ?? stored.tin),
      sst: String(legacy.fromSST ?? stored.sst),
      msic: String(legacy.fromMSIC ?? stored.msic),
      businessActivity: "",
      address1: addressLines[0] ?? stored.address1,
      address2: addressLines.slice(1).join(" ") || stored.address2,
      city: "",
      postcode: "",
      state: "",
      countryCode: "",
      phone: String(legacy.fromPhone ?? stored.phone),
      email: String(legacy.fromEmail ?? stored.email),
      bankName: String(legacy.bankName ?? stored.bankName),
      bankAccount: String(legacy.bankAcc ?? stored.bankAccount),
      bankHolder: String(legacy.bankHolder ?? stored.bankHolder),
    };
  } catch {
    return stored;
  }
}

interface Toast {
  id: string;
  message: string;
}

interface StudioContextValue {
  profile: Profile;
  setProfile: Dispatch<SetStateAction<Profile>>;
  stamp: StampDesign;
  setStamp: Dispatch<SetStateAction<StampDesign>>;
  doc: InvoiceDoc;
  setDoc: Dispatch<SetStateAction<InvoiceDoc>>;
  saved: SavedInvoice[];
  clients: SavedClient[];
  saveClient: (client: Client) => void;
  deleteClient: (id: string) => void;
  saveCurrentInvoice: () => void;
  loadSavedInvoice: (id: string) => void;
  deleteSavedInvoice: (id: string) => void;
  toasts: Toast[];
  notify: (message: string) => void;
  resetWorkspace: () => void;
  startFresh: () => void;
  newInvoice: () => void;
  exportBackup: () => Promise<Backup>;
  importBackup: (raw: unknown) => Promise<boolean>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [stamp, setStamp] = useState<StampDesign>(() =>
    sanitizeStamp(loadProfile(STORAGE_KEYS.stamp, DEFAULT_STAMP), DEFAULT_STAMP)
  );
  const [doc, setDoc] = useState<InvoiceDoc>(() =>
    normalizeDoc(loadJson<Partial<InvoiceDoc> | null>(STORAGE_KEYS.doc, null))
  );
  const [saved, setSaved] = useState<SavedInvoice[]>(() =>
    normalizeSaved(loadJson<unknown>(STORAGE_KEYS.saved, []))
  );
  const [clients, setClients] = useState<SavedClient[]>(() =>
    normalizeClients(loadJson<unknown>(STORAGE_KEYS.clients, []))
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.stamp, stamp);
  }, [stamp]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.doc, doc);
  }, [doc]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.saved, saved);
  }, [saved]);

  useEffect(() => {
    saveJson(STORAGE_KEYS.clients, clients);
  }, [clients]);

  const migratingImages = useRef(false);
  useEffect(() => {
    if (migratingImages.current) return;
    const logoLegacy = profile.logo?.startsWith("data:") ?? false;
    const signatureLegacy = doc.signature.image?.startsWith("data:") ?? false;
    const savedLegacy = saved.filter((entry) =>
      entry.doc.signature.image?.startsWith("data:")
    );
    if (!logoLegacy && !signatureLegacy && savedLegacy.length === 0) return;

    migratingImages.current = true;
    const cache = new Map<string, string>();

    const migrate = async (value: string): Promise<string> => {
      if (!value.startsWith("data:")) return value;
      const cached = cache.get(value);
      if (cached) return cached;
      const blob = await dataUrlToBlob(value);
      const id = await putImage(blob);
      cache.set(value, id);
      return id;
    };

    void (async () => {
      try {
        if (logoLegacy && profile.logo) {
          const legacy = profile.logo;
          const id = await migrate(legacy);
          setProfile((current) =>
            current.logo === legacy ? { ...current, logo: id } : current
          );
        }
        if (signatureLegacy && doc.signature.image) {
          const legacy = doc.signature.image;
          const id = await migrate(legacy);
          setDoc((current) =>
            current.signature.image === legacy
              ? { ...current, signature: { ...current.signature, image: id } }
              : current
          );
        }
        if (savedLegacy.length > 0) {
          const mapped = new Map<string, string>();
          for (const entry of savedLegacy) {
            const legacy = entry.doc.signature.image;
            if (legacy) mapped.set(legacy, await migrate(legacy));
          }
          setSaved((current) =>
            current.map((entry) => {
              const legacy = entry.doc.signature.image;
              if (!legacy || !mapped.has(legacy)) return entry;
              return {
                ...entry,
                doc: {
                  ...entry.doc,
                  signature: {
                    ...entry.doc.signature,
                    image: mapped.get(legacy)!,
                  },
                },
              };
            })
          );
        }
      } catch {
        // Leave legacy values in place; new uploads still go to IndexedDB.
      } finally {
        migratingImages.current = false;
      }
    })();
  }, [profile.logo, doc.signature.image, saved]);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const notify = useCallback((message: string) => {
    const id = makeId();
    setToasts((current) => [...current.slice(-2), { id, message }]);
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
    timers.current.push(timer);
  }, []);

  const saveCurrentInvoice = useCallback(() => {
    setSaved((current) => {
      const entry: SavedInvoice = {
        id: makeId(),
        savedAt: new Date().toISOString(),
        number: doc.number,
        client: doc.client.name,
        total: invoiceTotals(doc).total,
        doc,
      };
      const existing = current.findIndex((item) => item.number === doc.number);
      if (existing >= 0) {
        const next = [...current];
        next[existing] = { ...entry, id: current[existing].id };
        return next;
      }
      return [entry, ...current];
    });
    notify(`Invoice ${doc.number || "draft"} saved to this browser`);
  }, [doc, notify]);

  const loadSavedInvoice = useCallback(
    (id: string) => {
      const entry = saved.find((item) => item.id === id);
      if (!entry) return;
      setDoc(normalizeDoc(entry.doc));
      notify(`${entry.number} loaded — edit and re-save when ready`);
    },
    [saved, notify]
  );

  const saveClient = useCallback(
    (client: Client) => {
      const name = client.name.trim();
      if (!name) {
        notify("Add a client name before saving them");
        return;
      }
      setClients((current) => {
        const index = current.findIndex(
          (entry) => entry.client.name.trim().toLowerCase() === name.toLowerCase()
        );
        if (index >= 0) {
          const next = [...current];
          next[index] = {
            ...next[index],
            name,
            client: { ...client, name },
          };
          return next;
        }
        return [{ id: makeId(), name, client: { ...client, name } }, ...current];
      });
      notify(`${name} saved to your client list`);
    },
    [notify]
  );

  const deleteClient = useCallback(
    (id: string) => {
      setClients((current) => current.filter((entry) => entry.id !== id));
      notify("Client removed from your list");
    },
    [notify]
  );

  const deleteSavedInvoice = useCallback(
    (id: string) => {
      setSaved((current) => current.filter((item) => item.id !== id));
      notify("Saved invoice removed");
    },
    [notify]
  );

  const resetWorkspace = useCallback(() => {
    setProfile(DEFAULT_PROFILE);
    setStamp(DEFAULT_STAMP);
    setDoc(createDefaultDoc());
    notify("Workspace reset to the sample invoice");
  }, [notify]);

  const startFresh = useCallback(() => {
    setProfile(BLANK_PROFILE);
    setStamp(DEFAULT_STAMP);
    setDoc(createBlankDoc());
    notify("Blank workspace ready — add your business details");
  }, [notify]);

  const newInvoice = useCallback(() => {
    setDoc((current) => {
      const issueDate = todayISO();
      const base = createBlankDoc();
      const nextNumber = current.number
        .toUpperCase()
        .startsWith("INV")
        ? nextInvoiceNumber(current.number)
        : `INV-${new Date().getFullYear()}-001`;
      return {
        ...base,
        number: nextNumber,
        issueDate,
        dueDate: addDays(issueDate, 30),
        currency: current.currency,
        terms: current.terms,
        sstRate: current.sstRate,
        theme: current.theme,
        useStamp: current.useStamp,
        notes: current.notes,
        paymentMode: current.paymentMode,
        billingFrequency: current.billingFrequency,
        signature: current.signature,
        items: [
          {
            id: makeId(),
            desc: "",
            qty: 1,
            price: 0,
            classification: DEFAULT_CLASSIFICATION,
            taxType: current.sstRate > 0 ? "02" : "06",
          },
        ],
      };
    });
    notify("New invoice started — add a client and line items");
  }, [notify]);

  const exportBackup = useCallback(async (): Promise<Backup> => {
    const refs = new Set<string>();
    const addRef = (ref: string | null) => {
      if (ref && !ref.startsWith("data:") && !ref.startsWith("blob:")) {
        refs.add(ref);
      }
    };
    addRef(profile.logo);
    addRef(doc.signature.image);
    saved.forEach((entry) => addRef(entry.doc.signature.image));

    const assets: Record<string, string> = {};
    await Promise.all(
      [...refs].map(async (ref) => {
        const dataUrl = await imageRefToDataUrl(ref);
        if (dataUrl) assets[ref] = dataUrl;
      })
    );

    return {
      app: "invoice-and-chop",
      version: 3,
      exportedAt: new Date().toISOString(),
      profile,
      stamp,
      doc,
      saved,
      clients,
      assets,
    };
  }, [profile, stamp, doc, saved, clients]);

  const importBackup = useCallback(
    async (raw: unknown) => {
      if (!raw || typeof raw !== "object") return false;
      const data = raw as Partial<Backup>;

      if (data.assets && typeof data.assets === "object") {
        for (const [id, dataUrl] of Object.entries(data.assets)) {
          if (typeof dataUrl === "string" && dataUrl.startsWith("data:")) {
            try {
              const blob = await dataUrlToBlob(dataUrl);
              if (blob.type.startsWith("image/")) {
                await putImage(blob, id);
              }
            } catch {
              // Skip a broken asset; the rest of the backup can still load.
            }
          }
        }
      }

      if (data.profile && typeof data.profile === "object") {
        setProfile((current) => sanitizeProfile(data.profile, current));
      }
      if (data.stamp && typeof data.stamp === "object") {
        setStamp((current) => sanitizeStamp(data.stamp, current));
      }
      if (data.doc && typeof data.doc === "object") {
        setDoc(normalizeDoc(data.doc));
      }
      if (Array.isArray(data.saved)) {
        setSaved(normalizeSaved(data.saved));
      }
      if (Array.isArray(data.clients)) {
        setClients(normalizeClients(data.clients));
      }
      return true;
    },
    []
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      profile,
      setProfile,
      stamp,
      setStamp,
      doc,
      setDoc,
      saved,
      clients,
      saveClient,
      deleteClient,
      saveCurrentInvoice,
      loadSavedInvoice,
      deleteSavedInvoice,
      toasts,
      notify,
      resetWorkspace,
      startFresh,
      newInvoice,
      exportBackup,
      importBackup,
    }),
    [
      profile,
      stamp,
      doc,
      saved,
      clients,
      saveClient,
      deleteClient,
      saveCurrentInvoice,
      loadSavedInvoice,
      deleteSavedInvoice,
      toasts,
      notify,
      resetWorkspace,
      startFresh,
      newInvoice,
      exportBackup,
      importBackup,
    ]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const context = useContext(StudioContext);
  if (!context) throw new Error("useStudio must be used inside StudioProvider");
  return context;
}
