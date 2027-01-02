import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  computeDemandForecast,
  RawBloodRequest,
  RawDonationRecord,
  RawHospital,
  RawInventoryRow,
  RawInventoryTxn,
} from "@/lib/demand-forecast";

function extractCity(rel: unknown): string | null {
  if (!rel) return null;
  const obj = Array.isArray(rel) ? rel[0] : rel;
  if (!obj || typeof obj !== "object") return null;
  const record = obj as { city?: string | null; profiles?: unknown };
  if (typeof record.city === "string") return record.city;
  if (record.profiles) return extractCity(record.profiles);
  return null;
}

export async function GET(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization");
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: authHeader
      ? {
          headers: {
            Authorization: authHeader,
          },
        }
      : undefined,
  });

  try {
    const [reqRes, invRes, txnRes, donRes, hospRes] = await Promise.all([
      supabase
        .from("blood_requests")
        .select("id, blood_group, units_required, status, city, created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("blood_inventory")
        .select("blood_bank_id, blood_group, units, updated_at, blood_banks(profiles(city))"),
      supabase
        .from("inventory_transactions")
        .select(
          "id, blood_bank_id, blood_group, transaction_type, units, reference_id, created_at, blood_banks(profiles(city))"
        )
        .order("created_at", { ascending: true }),
      supabase
        .from("donation_records")
        .select("id, blood_group, donation_date, units_credited, inventory_added, created_at")
        .order("donation_date", { ascending: true }),
      supabase.from("hospitals").select("id, profiles(city)"),
    ]);

    const rlsScopeNotes: string[] = [];

    if (reqRes.error) {
      rlsScopeNotes.push(`blood_requests query limited: ${reqRes.error.message}`);
    }
    if (invRes.error) {
      rlsScopeNotes.push(`blood_inventory query limited: ${invRes.error.message}`);
    }
    if (txnRes.error) {
      rlsScopeNotes.push(
        "inventory_transactions are scoped by RLS (full history visible to Admins and owning Blood Banks)."
      );
    }
    if (donRes.error) {
      rlsScopeNotes.push(
        "donation_records are scoped by RLS (full history visible to Admins and Blood Banks)."
      );
    }
    if (hospRes.error) {
      rlsScopeNotes.push(`hospitals query limited: ${hospRes.error.message}`);
    }

    const requests: RawBloodRequest[] = (reqRes.data ?? []).map((r) => ({
      id: r.id,
      blood_group: r.blood_group,
      units_required: Number(r.units_required ?? 0),
      status: r.status,
      city: r.city ?? null,
      created_at: r.created_at,
    }));

    const inventory: RawInventoryRow[] = (invRes.data ?? []).map((i) => ({
      blood_bank_id: i.blood_bank_id,
      blood_group: i.blood_group,
      units: Number(i.units ?? 0),
      updated_at: i.updated_at,
      city: extractCity(i.blood_banks),
    }));

    const transactions: RawInventoryTxn[] = (txnRes.data ?? []).map((t) => ({
      id: t.id,
      blood_bank_id: t.blood_bank_id,
      blood_group: t.blood_group,
      transaction_type: t.transaction_type,
      units: Number(t.units ?? 0),
      reference_id: t.reference_id ?? null,
      created_at: t.created_at,
      city: extractCity(t.blood_banks),
    }));

    const donations: RawDonationRecord[] = (donRes.data ?? []).map((d) => ({
      id: d.id,
      blood_group: d.blood_group,
      donation_date: d.donation_date,
      units_credited: Number(d.units_credited ?? 0),
      inventory_added: Boolean(d.inventory_added),
      created_at: d.created_at,
    }));

    const hospitals: RawHospital[] = (hospRes.data ?? []).map((h) => ({
      id: h.id,
      city: extractCity(h.profiles),
    }));

    const forecast = computeDemandForecast({
      requests,
      inventory,
      transactions,
      donations,
      hospitals,
      rlsScopeNotes,
    });

    return NextResponse.json(forecast, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate demand forecast from Supabase.",
      },
      { status: 502 }
    );
  }
}
