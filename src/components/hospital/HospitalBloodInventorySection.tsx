"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { getSupabaseClient } from "@/lib/supabase";
import {
  BLOOD_GROUPS,
  getAvailabilityBadgeVariant,
  getAvailabilityStatus,
} from "@/lib/utils";
import { BloodGroup } from "@/types";

interface RawInventoryRow {
  blood_bank_id: string;
  blood_group: string;
  units: number;
  threshold: number;
  updated_at: string;
  blood_bank_name: string;
  blood_bank_contact: string | null;
}

export function HospitalBloodInventorySection() {
  const [rows, setRows] = useState<RawInventoryRow[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInventory = async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error: queryError } = await supabase
        .from("blood_inventory")
        .select(
          "blood_bank_id, blood_group, units, threshold, updated_at, blood_banks(blood_bank_name, blood_bank_contact)"
        )
        .order("updated_at", { ascending: false });

      if (queryError) throw queryError;

      const normalized: RawInventoryRow[] = (data ?? []).map((item) => {
        const bank = Array.isArray(item.blood_banks)
          ? item.blood_banks[0]
          : item.blood_banks;
        return {
          blood_bank_id: item.blood_bank_id,
          blood_group: item.blood_group,
          units: Number(item.units ?? 0),
          threshold: Number(item.threshold ?? 10),
          updated_at: item.updated_at,
          blood_bank_name:
            (bank as { blood_bank_name?: string } | null)?.blood_bank_name ??
            "Blood Bank",
          blood_bank_contact:
            (bank as { blood_bank_contact?: string | null } | null)
              ?.blood_bank_contact ?? null,
        };
      });

      setRows(normalized);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load live blood inventory right now."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();

    let channel: ReturnType<ReturnType<typeof getSupabaseClient>["channel"]> | null =
      null;
    try {
      const supabase = getSupabaseClient();
      channel = supabase
        .channel("hospital-blood-inventory-realtime")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "blood_inventory" },
          () => {
            loadInventory();
          }
        )
        .subscribe();
    } catch {
      // Ignore if realtime is unavailable
    }

    return () => {
      if (channel) {
        try {
          getSupabaseClient().removeChannel(channel);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const bankOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (!map.has(r.blood_bank_id)) {
        map.set(r.blood_bank_id, r.blood_bank_name);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ value: id, label: name }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (selectedBankId === "all") return rows;
    return rows.filter((r) => r.blood_bank_id === selectedBankId);
  }, [rows, selectedBankId]);

  const groupSummary = useMemo(() => {
    const totals = new Map<BloodGroup, number>();
    for (const bg of BLOOD_GROUPS) totals.set(bg, 0);
    for (const r of filteredRows) {
      const bg = r.blood_group as BloodGroup;
      if (totals.has(bg)) {
        totals.set(bg, (totals.get(bg) ?? 0) + r.units);
      }
    }
    return BLOOD_GROUPS.map((bg) => ({
      bloodGroup: bg,
      unitsAvailable: totals.get(bg) ?? 0,
    }));
  }, [filteredRows]);

  const bankBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        bloodBankId: string;
        bloodBankName: string;
        contact: string | null;
        totalUnits: number;
        groups: Record<string, number>;
      }
    >();

    for (const r of rows) {
      const entry = map.get(r.blood_bank_id) ?? {
        bloodBankId: r.blood_bank_id,
        bloodBankName: r.blood_bank_name,
        contact: r.blood_bank_contact,
        totalUnits: 0,
        groups: {},
      };
      entry.totalUnits += r.units;
      entry.groups[r.blood_group] = (entry.groups[r.blood_group] ?? 0) + r.units;
      map.set(r.blood_bank_id, entry);
    }

    return Array.from(map.values()).sort((a, b) => b.totalUnits - a.totalUnits);
  }, [rows]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Blood Group-Wise Inventory</CardTitle>
            <CardDescription>
              Live blood stock across registered blood banks (auto-updated)
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-56">
              <Select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                options={[
                  { label: "All Blood Banks", value: "all" },
                  ...bankOptions,
                ]}
              />
            </div>
            <Button variant="outline" size="sm" onClick={loadInventory} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {error ? (
            <p className="py-6 text-center text-sm text-[#DC2626]">{error}</p>
          ) : loading ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Loading live blood inventory...
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Blood Group</th>
                    <th className="py-3 px-3">Available Units</th>
                    <th className="py-3 px-3 w-48">Stock Level</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groupSummary.map((item) => {
                    const status = getAvailabilityStatus(item.unitsAvailable);
                    const pct = Math.min(
                      100,
                      Math.round((item.unitsAvailable / 50) * 100)
                    );
                    const barColor =
                      status === "Available"
                        ? "bg-[#16A34A]"
                        : status === "Low Stock"
                        ? "bg-[#F59E0B]"
                        : "bg-[#DC2626]";

                    return (
                      <tr key={item.bloodGroup} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3">
                          <span className="inline-flex h-8 w-11 items-center justify-center rounded-lg bg-red-50 font-bold text-[#C62828]">
                            {item.bloodGroup}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-bold text-[#1E293B]">
                          {item.unitsAvailable} units
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <Badge variant={getAvailabilityBadgeVariant(status)}>
                            {status}
                          </Badge>
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <Link href="/emergency-request">
                            <Button variant="ghost" size="sm">
                              Request
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {bankBreakdown.length > 0 && (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Stock by Blood Bank</CardTitle>
            <CardDescription>
              Verified blood banks currently holding inventory ({bankBreakdown.length})
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-4">Blood Bank</th>
                    <th className="pb-3 pr-4">Contact</th>
                    <th className="pb-3 pr-4">Available Groups</th>
                    <th className="pb-3 text-right">Total Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankBreakdown.map((bank) => (
                    <tr key={bank.bloodBankId} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-semibold text-[#1E293B]">
                        {bank.bloodBankName}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {bank.contact ?? "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(bank.groups)
                            .filter(([, units]) => units > 0)
                            .map(([bg, units]) => (
                              <Badge key={bg} variant="danger">
                                {bg}: {units}
                              </Badge>
                            ))}
                        </div>
                      </td>
                      <td className="py-3 text-right font-bold text-[#1E293B]">
                        {bank.totalUnits} units
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
