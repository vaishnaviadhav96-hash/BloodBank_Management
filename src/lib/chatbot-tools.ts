import { SupabaseClient } from "@supabase/supabase-js";

export interface GroqToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      additionalProperties: boolean;
    };
  };
}

const VALID_BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
const VALID_ORG_STATUSES = ["pending", "approved", "rejected"] as const;
const VALID_REQUEST_STATUSES = ["Pending", "Matched", "Dispatched", "Completed"] as const;
const VALID_REQUEST_PRIORITIES = ["Critical", "High", "Standard"] as const;
const VALID_AVAILABILITY = ["available", "unavailable", "temporarily_unavailable"] as const;
const VALID_ROLES = ["admin", "hospital", "blood_bank", "donor", "user"] as const;

export const CHAT_TOOLS: GroqToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "get_database_summary",
      description:
        "Get real-time aggregate counts from the Supabase database across users (profiles), hospitals, blood banks, donors, blood requests (by status), blood inventory (total units & available blood groups), and donors with recorded donations.",
      parameters: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_blood_banks",
      description:
        "Retrieve registered blood banks from public.blood_banks with exact count and optional filters for verification_status, city, or name search.",
      parameters: {
        type: "object",
        properties: {
          verification_status: {
            type: "string",
            enum: ["pending", "approved", "rejected"],
            description: "Filter by verification status.",
          },
          city: {
            type: "string",
            description: "Filter blood banks by city (case-insensitive partial match).",
          },
          search: {
            type: "string",
            description: "Search blood bank name or FDA license number.",
          },
          limit: {
            type: "integer",
            description: "Maximum number of blood bank rows to return (1-50, default 20).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_hospitals",
      description:
        "Retrieve registered hospitals from public.hospitals with exact count and optional filters for verification_status, blood_group, city, or name search.",
      parameters: {
        type: "object",
        properties: {
          verification_status: {
            type: "string",
            enum: ["pending", "approved", "rejected"],
            description: "Filter by verification status.",
          },
          blood_group: {
            type: "string",
            enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            description: "Filter hospitals matching a blood group.",
          },
          city: {
            type: "string",
            description: "Filter hospitals by city (case-insensitive partial match).",
          },
          search: {
            type: "string",
            description: "Search hospital name or license ID.",
          },
          limit: {
            type: "integer",
            description: "Maximum number of hospital rows to return (1-50, default 20).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_blood_inventory",
      description:
        "Retrieve real-time blood stock from public.blood_inventory joined with blood banks. Calculates total units, units per blood group, available blood groups, low-stock alerts, expiring soon units, and the blood bank with the highest available stock.",
      parameters: {
        type: "object",
        properties: {
          blood_group: {
            type: "string",
            enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            description: "Optional blood group filter.",
          },
          blood_bank_name: {
            type: "string",
            description: "Optional partial blood bank name filter.",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_blood_requests",
      description:
        "Retrieve blood requests from public.blood_requests with exact counts, status breakdown (Pending, Matched, Dispatched, Completed), total units requested, and optional filters.",
      parameters: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: ["Pending", "Matched", "Dispatched", "Completed"],
            description: "Filter by request status.",
          },
          priority: {
            type: "string",
            enum: ["Critical", "High", "Standard"],
            description: "Filter by request priority.",
          },
          blood_group: {
            type: "string",
            enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            description: "Filter by requested blood group.",
          },
          city: {
            type: "string",
            description: "Filter by city (case-insensitive partial match).",
          },
          limit: {
            type: "integer",
            description: "Maximum number of request records to return (1-50, default 15).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_donors_and_donations",
      description:
        "Retrieve donor profiles and donation records from public.donor_profiles. Note: this schema tracks donations via last_donation_date on donor_profiles (there is no separate donations table). Supports filtering by blood_group, availability_status, or only_with_donations.",
      parameters: {
        type: "object",
        properties: {
          blood_group: {
            type: "string",
            enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            description: "Optional blood group filter.",
          },
          availability_status: {
            type: "string",
            enum: ["available", "unavailable", "temporarily_unavailable"],
            description: "Optional donor availability filter.",
          },
          only_with_donations: {
            type: "boolean",
            description:
              "When true, return only donors who have a recorded last_donation_date, ordered most recent first.",
          },
          limit: {
            type: "integer",
            description: "Maximum number of records to return (1-50, default 15).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_users_count",
      description:
        "Get the exact count of ALL registered users from public.profiles and the full breakdown by role (admin, hospital, blood_bank, donor/user). Omit role unless the user explicitly asks to count only one specific role.",
      parameters: {
        type: "object",
        properties: {
          role: {
            type: "string",
            enum: ["admin", "hospital", "blood_bank", "donor", "user"],
            description: "ONLY pass this if the user explicitly asks to filter to one specific role.",
          },
        },
        additionalProperties: false,
      },
    },
  },
];

function clampLimit(val: unknown, fallback: number, max = 50): number {
  const n = typeof val === "number" ? Math.floor(val) : Number.parseInt(String(val ?? ""), 10);
  if (Number.isNaN(n) || n < 1) return fallback;
  return Math.min(n, max);
}

function asString(val: unknown): string | undefined {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function isOneOf<T extends string>(val: unknown, allowed: readonly T[]): val is T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val);
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function getProfileRelation(row: { profiles?: unknown }): {
  city?: string | null;
  address?: string | null;
  full_name?: string | null;
  mobile?: string | null;
} | null {
  const p = row.profiles;
  if (!p) return null;
  if (Array.isArray(p)) {
    return (p[0] as { city?: string | null; address?: string | null; full_name?: string | null; mobile?: string | null }) ?? null;
  }
  return p as { city?: string | null; address?: string | null; full_name?: string | null; mobile?: string | null };
}

function formatError(table: string, message?: string) {
  return {
    ok: false,
    error: `Unable to query ${table}: ${message || "access denied or database error"}.`,
  };
}

async function getDatabaseSummary(supabase: SupabaseClient) {
  const [
    profilesRes,
    hospitalsRes,
    bloodBanksRes,
    donorsRes,
    requestsRes,
    inventoryRes,
  ] = await Promise.all([
    supabase.from("profiles").select("role", { count: "exact" }),
    supabase.from("hospitals").select("verification_status", { count: "exact" }),
    supabase.from("blood_banks").select("verification_status", { count: "exact" }),
    supabase
      .from("donor_profiles")
      .select("blood_group, availability_status, last_donation_date", { count: "exact" }),
    supabase.from("blood_requests").select("status, priority, units_required", { count: "exact" }),
    supabase.from("blood_inventory").select("blood_group, units, expiring_soon, threshold"),
  ]);

  const errors: string[] = [];

  const profilesByRole: Record<string, number> = {};
  if (profilesRes.error || profilesRes.count === null) {
    errors.push("profiles (may require authenticated role under RLS)");
  } else {
    for (const row of profilesRes.data ?? []) {
      const r = String(row.role ?? "unknown");
      profilesByRole[r] = (profilesByRole[r] ?? 0) + 1;
    }
  }

  const hospitalsByStatus: Record<string, number> = {};
  if (hospitalsRes.error) {
    errors.push(`hospitals: ${hospitalsRes.error.message}`);
  } else {
    for (const row of hospitalsRes.data ?? []) {
      const s = String(row.verification_status ?? "unknown");
      hospitalsByStatus[s] = (hospitalsByStatus[s] ?? 0) + 1;
    }
  }

  const bloodBanksByStatus: Record<string, number> = {};
  if (bloodBanksRes.error) {
    errors.push(`blood_banks: ${bloodBanksRes.error.message}`);
  } else {
    for (const row of bloodBanksRes.data ?? []) {
      const s = String(row.verification_status ?? "unknown");
      bloodBanksByStatus[s] = (bloodBanksByStatus[s] ?? 0) + 1;
    }
  }

  let donorsWithDonations = 0;
  let availableDonors = 0;
  if (donorsRes.error || donorsRes.count === null) {
    errors.push("donor_profiles (may require authenticated role under RLS)");
  } else {
    for (const row of donorsRes.data ?? []) {
      if (row.last_donation_date) donorsWithDonations += 1;
      if (row.availability_status === "available") availableDonors += 1;
    }
  }

  const requestsByStatus: Record<string, number> = {
    Pending: 0,
    Matched: 0,
    Dispatched: 0,
    Completed: 0,
  };
  let totalUnitsRequested = 0;
  if (requestsRes.error) {
    errors.push(`blood_requests: ${requestsRes.error.message}`);
  } else {
    for (const row of requestsRes.data ?? []) {
      const s = String(row.status ?? "unknown");
      requestsByStatus[s] = (requestsByStatus[s] ?? 0) + 1;
      totalUnitsRequested += Number(row.units_required ?? 0);
    }
  }

  const inventoryByGroup: Record<string, number> = {};
  let totalInventoryUnits = 0;
  let totalExpiringSoon = 0;
  if (inventoryRes.error) {
    errors.push(`blood_inventory: ${inventoryRes.error.message}`);
  } else {
    for (const row of inventoryRes.data ?? []) {
      const bg = String(row.blood_group ?? "unknown");
      const units = Number(row.units ?? 0);
      inventoryByGroup[bg] = (inventoryByGroup[bg] ?? 0) + units;
      totalInventoryUnits += units;
      totalExpiringSoon += Number(row.expiring_soon ?? 0);
    }
  }

  return {
    ok: true,
    registered_users: profilesRes.error || profilesRes.count === null ? "restricted_by_rls" : profilesRes.count,
    users_by_role: profilesRes.error || profilesRes.count === null ? null : profilesByRole,
    registered_hospitals: hospitalsRes.error ? "unavailable" : hospitalsRes.count ?? 0,
    hospitals_by_status: hospitalsRes.error ? null : hospitalsByStatus,
    registered_blood_banks: bloodBanksRes.error ? "unavailable" : bloodBanksRes.count ?? 0,
    blood_banks_by_status: bloodBanksRes.error ? null : bloodBanksByStatus,
    registered_donors: donorsRes.error || donorsRes.count === null ? "restricted_by_rls" : donorsRes.count,
    available_donors: donorsRes.error || donorsRes.count === null ? null : availableDonors,
    recorded_donations_count: donorsRes.error || donorsRes.count === null ? "restricted_by_rls" : donorsWithDonations,
    blood_requests_total: requestsRes.error ? "unavailable" : requestsRes.count ?? 0,
    blood_requests_by_status: requestsRes.error ? null : requestsByStatus,
    total_units_requested: requestsRes.error ? null : totalUnitsRequested,
    blood_inventory_total_units: inventoryRes.error ? "unavailable" : totalInventoryUnits,
    blood_inventory_by_group: inventoryRes.error ? null : inventoryByGroup,
    blood_inventory_expiring_soon: inventoryRes.error ? null : totalExpiringSoon,
    available_blood_groups: inventoryRes.error
      ? null
      : Object.entries(inventoryByGroup)
          .filter(([, units]) => units > 0)
          .map(([bg]) => bg),
    schema_note:
      "Donation records are tracked via donor_profiles.last_donation_date (no separate donations table exists).",
    warnings: errors.length > 0 ? errors : undefined,
  };
}

async function listBloodBanks(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const status = isOneOf(args.verification_status, VALID_ORG_STATUSES)
    ? args.verification_status
    : undefined;
  const city = asString(args.city);
  const search = asString(args.search);
  const limit = clampLimit(args.limit, 20, 50);

  let query = supabase
    .from("blood_banks")
    .select(
      "id, blood_bank_name, fda_license_number, cold_storage_capacity, verification_status, blood_bank_email, blood_bank_contact, created_at, profiles(city, address, full_name, mobile)",
      { count: "exact" }
    )
    .order("blood_bank_name", { ascending: true });

  if (status) {
    query = query.eq("verification_status", status);
  }
  if (search) {
    query = query.or(
      `blood_bank_name.ilike.%${search}%,fda_license_number.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    return formatError("blood_banks", error.message);
  }

  const formatted = (data ?? [])
    .map((row) => {
      const p = getProfileRelation(row);
      return {
        blood_bank_name: row.blood_bank_name,
        fda_license_number: row.fda_license_number,
        cold_storage_capacity: row.cold_storage_capacity,
        verification_status: row.verification_status,
        city: p?.city ?? null,
        address: p?.address ?? null,
        contact: row.blood_bank_contact ?? p?.mobile ?? null,
        email: row.blood_bank_email ?? null,
      };
    })
    .filter((item) => {
      if (!city) return true;
      return normalizeText(item.city).includes(normalizeText(city));
    });

  return {
    ok: true,
    total_matching_count: city ? formatted.length : count ?? formatted.length,
    returned_count: Math.min(formatted.length, limit),
    truncated: formatted.length > limit,
    filters_applied: { verification_status: status ?? null, city: city ?? null, search: search ?? null },
    blood_banks: formatted.slice(0, limit),
  };
}

async function listHospitals(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const status = isOneOf(args.verification_status, VALID_ORG_STATUSES)
    ? args.verification_status
    : undefined;
  const bloodGroup = isOneOf(args.blood_group, VALID_BLOOD_GROUPS)
    ? args.blood_group
    : undefined;
  const city = asString(args.city);
  const search = asString(args.search);
  const limit = clampLimit(args.limit, 20, 50);

  let query = supabase
    .from("hospitals")
    .select(
      "id, hospital_name, registration_license_id, licence_number, verification_status, blood_group, blood_groups_available, hospital_email, hospital_contact, profiles(city, address, mobile)",
      { count: "exact" }
    )
    .order("hospital_name", { ascending: true });

  if (status) {
    query = query.eq("verification_status", status);
  }
  if (bloodGroup) {
    query = query.or(
      `blood_group.eq.${bloodGroup},blood_groups_available.cs.{${bloodGroup}}`
    );
  }
  if (search) {
    query = query.or(
      `hospital_name.ilike.%${search}%,registration_license_id.ilike.%${search}%`
    );
  }

  const { data, error, count } = await query;

  if (error) {
    return formatError("hospitals", error.message);
  }

  const formatted = (data ?? [])
    .map((row) => {
      const p = getProfileRelation(row);
      return {
        hospital_name: row.hospital_name,
        registration_license_id: row.registration_license_id,
        verification_status: row.verification_status,
        blood_group: row.blood_group ?? null,
        blood_groups_available: row.blood_groups_available ?? [],
        city: p?.city ?? null,
        contact: row.hospital_contact ?? p?.mobile ?? null,
      };
    })
    .filter((item) => {
      if (!city) return true;
      return normalizeText(item.city).includes(normalizeText(city));
    });

  return {
    ok: true,
    total_matching_count: city ? formatted.length : count ?? formatted.length,
    returned_count: Math.min(formatted.length, limit),
    truncated: formatted.length > limit,
    filters_applied: {
      verification_status: status ?? null,
      blood_group: bloodGroup ?? null,
      city: city ?? null,
      search: search ?? null,
    },
    hospitals: formatted.slice(0, limit),
  };
}

async function getBloodInventory(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const bloodGroup = isOneOf(args.blood_group, VALID_BLOOD_GROUPS)
    ? args.blood_group
    : undefined;
  const bloodBankName = asString(args.blood_bank_name);

  let query = supabase
    .from("blood_inventory")
    .select(
      "id, blood_bank_id, blood_group, units, expiring_soon, threshold, updated_at, blood_banks(blood_bank_name, verification_status)"
    )
    .order("units", { ascending: false });

  if (bloodGroup) {
    query = query.eq("blood_group", bloodGroup);
  }

  const { data, error } = await query;

  if (error) {
    return formatError("blood_inventory", error.message);
  }

  const rows = (data ?? [])
    .map((row) => {
      const bb = Array.isArray(row.blood_banks) ? row.blood_banks[0] : row.blood_banks;
      return {
        blood_bank_id: row.blood_bank_id,
        blood_bank_name: (bb as { blood_bank_name?: string } | null)?.blood_bank_name ?? "Unknown Blood Bank",
        blood_group: row.blood_group,
        units: Number(row.units ?? 0),
        expiring_soon: Number(row.expiring_soon ?? 0),
        threshold: Number(row.threshold ?? 10),
        updated_at: row.updated_at,
      };
    })
    .filter((r) => {
      if (!bloodBankName) return true;
      return normalizeText(r.blood_bank_name).includes(normalizeText(bloodBankName));
    });

  const unitsByBloodGroup: Record<string, number> = {};
  const unitsByBank = new Map<string, { blood_bank_name: string; total_units: number; groups: Record<string, number> }>();
  let totalUnits = 0;
  let totalExpiringSoon = 0;
  const lowStockItems: Array<{ blood_bank_name: string; blood_group: string; units: number; threshold: number }> = [];

  for (const r of rows) {
    totalUnits += r.units;
    totalExpiringSoon += r.expiring_soon;
    unitsByBloodGroup[r.blood_group] = (unitsByBloodGroup[r.blood_group] ?? 0) + r.units;

    const current = unitsByBank.get(r.blood_bank_id) ?? {
      blood_bank_name: r.blood_bank_name,
      total_units: 0,
      groups: {},
    };
    current.total_units += r.units;
    current.groups[r.blood_group] = (current.groups[r.blood_group] ?? 0) + r.units;
    unitsByBank.set(r.blood_bank_id, current);

    if (r.units <= r.threshold) {
      lowStockItems.push({
        blood_bank_name: r.blood_bank_name,
        blood_group: r.blood_group,
        units: r.units,
        threshold: r.threshold,
      });
    }
  }

  const rankedBanks = Array.from(unitsByBank.values()).sort(
    (a, b) => b.total_units - a.total_units
  );

  return {
    ok: true,
    record_count: rows.length,
    total_units_available: totalUnits,
    total_expiring_soon: totalExpiringSoon,
    available_blood_groups: Object.entries(unitsByBloodGroup)
      .filter(([, units]) => units > 0)
      .map(([bg]) => bg),
    units_by_blood_group: unitsByBloodGroup,
    highest_stock_blood_bank: rankedBanks[0] ?? null,
    blood_banks_ranked_by_stock: rankedBanks.slice(0, 10),
    low_stock_alerts: lowStockItems.slice(0, 15),
    filters_applied: { blood_group: bloodGroup ?? null, blood_bank_name: bloodBankName ?? null },
  };
}

async function getBloodRequests(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const status = isOneOf(args.status, VALID_REQUEST_STATUSES) ? args.status : undefined;
  const priority = isOneOf(args.priority, VALID_REQUEST_PRIORITIES) ? args.priority : undefined;
  const bloodGroup = isOneOf(args.blood_group, VALID_BLOOD_GROUPS) ? args.blood_group : undefined;
  const city = asString(args.city);
  const limit = clampLimit(args.limit, 15, 50);

  let query = supabase
    .from("blood_requests")
    .select(
      "id, patient_name, hospital_name, city, blood_group, units_required, priority, status, contact_phone, created_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (bloodGroup) query = query.eq("blood_group", bloodGroup);
  if (city) query = query.ilike("city", `%${city}%`);

  const { data, error, count } = await query;

  if (error) {
    return formatError("blood_requests", error.message);
  }

  const rows = data ?? [];
  const byStatus: Record<string, number> = {
    Pending: 0,
    Matched: 0,
    Dispatched: 0,
    Completed: 0,
  };
  let totalUnitsRequested = 0;

  for (const r of rows) {
    const s = String(r.status ?? "unknown");
    byStatus[s] = (byStatus[s] ?? 0) + 1;
    totalUnitsRequested += Number(r.units_required ?? 0);
  }

  return {
    ok: true,
    total_matching_count: count ?? rows.length,
    total_units_requested: totalUnitsRequested,
    breakdown_by_status: byStatus,
    returned_count: Math.min(rows.length, limit),
    truncated: rows.length > limit,
    filters_applied: {
      status: status ?? null,
      priority: priority ?? null,
      blood_group: bloodGroup ?? null,
      city: city ?? null,
    },
    requests: rows.slice(0, limit).map((r) => ({
      hospital_name: r.hospital_name,
      city: r.city,
      blood_group: r.blood_group,
      units_required: r.units_required,
      priority: r.priority,
      status: r.status,
      created_at: r.created_at,
    })),
  };
}

async function getDonorsAndDonations(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const bloodGroup = isOneOf(args.blood_group, VALID_BLOOD_GROUPS) ? args.blood_group : undefined;
  const availability = isOneOf(args.availability_status, VALID_AVAILABILITY)
    ? args.availability_status
    : undefined;
  const onlyWithDonations = args.only_with_donations === true;
  const limit = clampLimit(args.limit, 15, 50);

  let query = supabase
    .from("donor_profiles")
    .select(
      "id, blood_group, weight, last_donation_date, available, availability_status, eligibility_status, created_at, profiles(full_name, city)",
      { count: "exact" }
    );

  if (bloodGroup) query = query.eq("blood_group", bloodGroup);
  if (availability) query = query.eq("availability_status", availability);
  if (onlyWithDonations) {
    query = query.not("last_donation_date", "is", null).order("last_donation_date", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, error, count } = await query;

  if (error || count === null) {
    return formatError(
      "donor_profiles",
      error?.message || "access restricted by RLS policy (please ensure you are signed in)"
    );
  }

  const rows = data ?? [];
  const byBloodGroup: Record<string, number> = {};
  let donationsRecorded = 0;
  let availableCount = 0;

  for (const r of rows) {
    const bg = String(r.blood_group ?? "unknown");
    byBloodGroup[bg] = (byBloodGroup[bg] ?? 0) + 1;
    if (r.last_donation_date) donationsRecorded += 1;
    if (r.availability_status === "available") availableCount += 1;
  }

  return {
    ok: true,
    total_matching_donors: count,
    available_donors: availableCount,
    recorded_donations_count: donationsRecorded,
    donors_by_blood_group: byBloodGroup,
    returned_count: Math.min(rows.length, limit),
    truncated: rows.length > limit,
    schema_note:
      "Donation records are stored via donor_profiles.last_donation_date (no separate donations table exists).",
    records: rows.slice(0, limit).map((r) => {
      const p = getProfileRelation(r);
      return {
        donor_name: p?.full_name ?? "Registered Donor",
        city: p?.city ?? null,
        blood_group: r.blood_group,
        availability_status: r.availability_status,
        eligibility_status: r.eligibility_status,
        last_donation_date: r.last_donation_date,
      };
    }),
  };
}

async function getUsersCount(
  supabase: SupabaseClient,
  args: Record<string, unknown>
) {
  const role = isOneOf(args.role, VALID_ROLES) ? args.role : undefined;

  const { data, error, count } = await supabase
    .from("profiles")
    .select("role", { count: "exact" });

  if (error || count === null) {
    return formatError(
      "profiles",
      error?.message || "access restricted by RLS policy (please ensure you are signed in)"
    );
  }

  const byRole: Record<string, number> = {};
  for (const r of data ?? []) {
    const roleName = String(r.role ?? "unknown");
    byRole[roleName] = (byRole[roleName] ?? 0) + 1;
  }

  return {
    ok: true,
    total_users: count,
    users_by_role: byRole,
    filtered_role: role ?? null,
    filtered_role_count: role ? (byRole[role] ?? 0) : null,
  };
}

export async function executeChatTool(
  supabase: SupabaseClient,
  toolName: string,
  rawArgs: string | undefined
): Promise<Record<string, unknown>> {
  let args: Record<string, unknown> = {};
  if (rawArgs && rawArgs.trim()) {
    try {
      const parsed = JSON.parse(rawArgs);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        args = parsed as Record<string, unknown>;
      }
    } catch {
      return { ok: false, error: "Invalid tool arguments JSON." };
    }
  }

  switch (toolName) {
    case "get_database_summary":
      return getDatabaseSummary(supabase);
    case "list_blood_banks":
      return listBloodBanks(supabase, args);
    case "list_hospitals":
      return listHospitals(supabase, args);
    case "get_blood_inventory":
      return getBloodInventory(supabase, args);
    case "get_blood_requests":
      return getBloodRequests(supabase, args);
    case "get_donors_and_donations":
      return getDonorsAndDonations(supabase, args);
    case "get_users_count":
      return getUsersCount(supabase, args);
    default:
      return { ok: false, error: `Unknown tool: ${toolName}` };
  }
}
