"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Droplet,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Alert } from "@/components/ui/Alert";
import {
  SAMPLE_BLOOD_REQUESTS,
  SAMPLE_INVENTORY,
  SAMPLE_INVENTORY_TRANSACTIONS,
} from "@/data/mockData";
import {
  BLOOD_GROUPS,
  getAvailabilityBadgeVariant,
  getAvailabilityStatus,
  getPriorityBadgeVariant,
  getRequestStatusBadgeVariant,
} from "@/lib/utils";
import { BloodGroup, InventoryItem, InventoryTransaction, RequestStatus } from "@/types";
import { getSupabaseClient } from "@/lib/supabase";
import {
  BloodBankProfileData,
  BloodBankProfileSection,
} from "@/components/blood-bank/BloodBankProfileSection";
import { InventoryAlertSettingsSection } from "@/components/blood-bank/InventoryAlertSettingsSection";

function BloodBankDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "overview";
  const [bloodBankId, setBloodBankId] = useState<string | null>(null);
  const [fullBankProfile, setFullBankProfile] = useState<BloodBankProfileData | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>(
    BLOOD_GROUPS.map((bg) => ({
      bloodGroup: bg,
      unitsAvailable: 0,
      expiringSoon: 0,
      minThreshold: 10,
      lastRestocked: "—",
    }))
  );
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [donors, setDonors] = useState<
    Array<{
      id: string;
      fullName: string;
      bloodGroup: string;
      weight: number | null;
      available: boolean;
      availabilityStatus: "available" | "temporarily_unavailable" | "unavailable";
      mobile: string;
      city: string;
    }>
  >([]);
  const [requests, setRequests] = useState<
    Array<{
      id: string;
      patientName: string;
      hospitalName: string;
      city: string;
      bloodGroup: BloodGroup;
      unitsRequired: number;
      priority: "Critical" | "High" | "Standard";
      status: RequestStatus;
    }>
  >([]);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const [{ data: bank }, { data: userProfile }] = await Promise.all([
            supabase
              .from("blood_banks")
              .select(
                "id, blood_bank_name, fda_license_number, cold_storage_capacity, blood_bank_email, blood_bank_contact, verification_status, verification_remark, licence_document_path"
              )
              .eq("user_id", session.user.id)
              .maybeSingle(),
            supabase
              .from("profiles")
              .select("full_name, email, mobile, address, city")
              .eq("id", session.user.id)
              .maybeSingle(),
          ]);

          setFullBankProfile({
            bloodBankId: bank?.id ?? null,
            userId: session.user.id,
            bloodBankName: bank?.blood_bank_name ?? userProfile?.full_name ?? "",
            registrationId: bank?.id ? bank.id.slice(0, 8).toUpperCase() : "N/A",
            fdaLicenseNumber: bank?.fda_license_number ?? "",
            email: bank?.blood_bank_email ?? userProfile?.email ?? session.user.email ?? "",
            mobile: bank?.blood_bank_contact ?? userProfile?.mobile ?? "",
            address: userProfile?.address ?? "",
            city: userProfile?.city ?? "",
            coldStorageCapacity: bank?.cold_storage_capacity ?? "",
            authorizedName: userProfile?.full_name ?? "",
            authorizedEmail: userProfile?.email ?? session.user.email ?? "",
            authorizedMobile: userProfile?.mobile ?? "",
            verificationStatus: bank?.verification_status ?? "pending",
            verificationRemark: bank?.verification_remark ?? null,
            licenceDocumentPath: bank?.licence_document_path ?? null,
          });

          if (bank?.id) {
            setBloodBankId(bank.id);
            const [{ data: invData }, { data: txnData }] = await Promise.all([
              supabase
                .from("blood_inventory")
                .select("blood_group, units, expiring_soon, threshold, updated_at")
                .eq("blood_bank_id", bank.id),
              supabase
                .from("inventory_transactions")
                .select("id, blood_group, transaction_type, units, actor, note, created_at")
                .eq("blood_bank_id", bank.id)
                .order("created_at", { ascending: false })
                .limit(20),
            ]);

            if (invData && invData.length > 0) {
              const map = new Map(invData.map((i) => [i.blood_group, i]));
              setInventory(
                BLOOD_GROUPS.map((bg) => {
                  const row = map.get(bg);
                  return {
                    bloodGroup: bg,
                    unitsAvailable: row?.units ?? 0,
                    expiringSoon: row?.expiring_soon ?? 0,
                    minThreshold: row?.threshold ?? 10,
                    lastRestocked: row?.updated_at
                      ? new Date(row.updated_at).toLocaleDateString()
                      : "—",
                  };
                })
              );
            }

            if (txnData) {
              setTransactions(
                txnData.map((t) => ({
                  id: t.id,
                  timestamp: new Date(t.created_at).toLocaleString(),
                  bloodGroup: t.blood_group as BloodGroup,
                  type: t.transaction_type as InventoryTransaction["type"],
                  units: t.units,
                  actor: t.actor,
                  note: t.note ?? "",
                }))
              );
            }
          }
        }

        const [{ data }, { data: donorsData }] = await Promise.all([
          supabase
            .from("blood_requests")
            .select("id, patient_name, hospital_name, city, blood_group, units_required, priority, status")
            .order("created_at", { ascending: false }),
          supabase
            .from("donor_profiles")
            .select("id, blood_group, weight, available, availability_status, profiles(full_name, mobile, city)")
            .order("created_at", { ascending: false }),
        ]);

        if (donorsData) {
          setDonors(
            donorsData.map((d) => {
              const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
              const rawStatus = d.availability_status;
              const availabilityStatus:
                | "available"
                | "temporarily_unavailable"
                | "unavailable" =
                rawStatus === "unavailable" ||
                rawStatus === "temporarily_unavailable" ||
                rawStatus === "available"
                  ? rawStatus
                  : d.available
                  ? "available"
                  : "unavailable";
              return {
                id: d.id,
                fullName: p?.full_name ?? "Donor",
                bloodGroup: d.blood_group,
                weight: d.weight,
                available: d.available,
                availabilityStatus,
                mobile: p?.mobile ?? "N/A",
                city: p?.city ?? "N/A",
              };
            })
          );
        }

        if (data) {
          setRequests(
            data.map((r) => ({
              id: r.id,
              patientName: r.patient_name,
              hospitalName: r.hospital_name,
              city: r.city ?? "",
              bloodGroup: r.blood_group as BloodGroup,
              unitsRequired: r.units_required,
              priority: r.priority,
              status: r.status,
            }))
          );
        }
      } catch {
        // Ignore if Supabase is not configured
      }
    };
    loadRequests();

    let supabaseChannel: ReturnType<ReturnType<typeof getSupabaseClient>["channel"]> | null =
      null;
    try {
      const supabase = getSupabaseClient();
      supabaseChannel = supabase
        .channel("donor-profiles-realtime")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "donor_profiles" },
          (payload) => {
            const updated = payload.new as {
              id: string;
              available?: boolean;
              availability_status?: string;
            };
            const nextStatus:
              | "available"
              | "temporarily_unavailable"
              | "unavailable" =
              updated.availability_status === "unavailable" ||
              updated.availability_status === "temporarily_unavailable" ||
              updated.availability_status === "available"
                ? updated.availability_status
                : updated.available
                ? "available"
                : "unavailable";
            setDonors((prev) =>
              prev.map((d) =>
                d.id === updated.id
                  ? {
                      ...d,
                      available: updated.available ?? nextStatus === "available",
                      availabilityStatus: nextStatus,
                    }
                  : d
              )
            );
          }
        )
        .subscribe();
    } catch {
      // Ignore if Supabase is not configured
    }

    return () => {
      if (supabaseChannel) {
        try {
          getSupabaseClient().removeChannel(supabaseChannel);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const [modalMode, setModalMode] = useState<"add" | "update" | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>("O+");
  const [unitsInput, setUnitsInput] = useState("5");
  const [noteInput, setNoteInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalUnits = inventory.reduce((sum, item) => sum + item.unitsAvailable, 0);
  const expiringUnits = inventory.reduce((sum, item) => sum + item.expiringSoon, 0);
  const lowStockCount = inventory.filter(
    (item) => item.unitsAvailable <= item.minThreshold
  ).length;

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.max(0, Number(unitsInput) || 0);
    const currentItem = inventory.find((i) => i.bloodGroup === selectedGroup);
    const nextUnits =
      modalMode === "add" ? (currentItem?.unitsAvailable ?? 0) + amount : amount;

    const txnType: InventoryTransaction["type"] =
      modalMode === "add" ? "Added" : "Adjusted";
    const txnNote =
      noteInput.trim() ||
      (modalMode === "add" ? "Manual stock addition" : "Stock count updated");
    let insertedTxn: InventoryTransaction = {
      id: `TXN-${Math.floor(302 + Math.random() * 600)}`,
      timestamp: new Date().toLocaleString(),
      bloodGroup: selectedGroup,
      type: txnType,
      units: amount,
      actor: "Blood Bank Manager",
      note: txnNote,
    };

    if (bloodBankId) {
      try {
        const supabase = getSupabaseClient();
        const { error } = await supabase.from("blood_inventory").upsert(
          {
            blood_bank_id: bloodBankId,
            blood_group: selectedGroup,
            units: nextUnits,
            expiring_soon: currentItem?.expiringSoon ?? 0,
            threshold: currentItem?.minThreshold ?? 10,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "blood_bank_id,blood_group" }
        );
        if (error) throw error;

        const { data: txnRow, error: txnError } = await supabase
          .from("inventory_transactions")
          .insert({
            blood_bank_id: bloodBankId,
            blood_group: selectedGroup,
            transaction_type: txnType,
            units: amount,
            actor: "Blood Bank Manager",
            note: txnNote,
          })
          .select("id, created_at")
          .single();

        if (!txnError && txnRow) {
          insertedTxn = {
            ...insertedTxn,
            id: txnRow.id,
            timestamp: new Date(txnRow.created_at).toLocaleString(),
          };
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Failed to save stock.");
        return;
      }
    }

    setInventory((prev) =>
      prev.map((item) => {
        if (item.bloodGroup !== selectedGroup) return item;
        return {
          ...item,
          unitsAvailable: nextUnits,
          lastRestocked: new Date().toISOString().slice(0, 10),
        };
      })
    );

    setTransactions((prev) => [insertedTxn, ...prev]);
    setFeedback(
      `${modalMode === "add" ? "Added" : "Updated"} ${selectedGroup} stock (${amount} units).`
    );
    setModalMode(null);
    setNoteInput("");
  };

  const handleRemoveExpired = async () => {
    if (expiringUnits === 0) {
      setFeedback("No expired or expiring units to remove.");
      return;
    }

    const updatedInventory = inventory.map((item) => ({
      ...item,
      unitsAvailable: Math.max(0, item.unitsAvailable - item.expiringSoon),
      expiringSoon: 0,
    }));

    const expiredNote = `Cleared ${expiringUnits} expiring units across blood groups`;
    let expiredTxn: InventoryTransaction = {
      id: `TXN-${Math.floor(302 + Math.random() * 600)}`,
      timestamp: new Date().toLocaleString(),
      bloodGroup: "O+",
      type: "Expired Removed",
      units: expiringUnits,
      actor: "Lab QA Officer",
      note: expiredNote,
    };

    if (bloodBankId) {
      try {
        const supabase = getSupabaseClient();
        const { error } = await supabase.from("blood_inventory").upsert(
          updatedInventory.map((item) => ({
            blood_bank_id: bloodBankId,
            blood_group: item.bloodGroup,
            units: item.unitsAvailable,
            expiring_soon: 0,
            threshold: item.minThreshold,
            updated_at: new Date().toISOString(),
          })),
          { onConflict: "blood_bank_id,blood_group" }
        );
        if (error) throw error;

        const { data: txnRow, error: txnError } = await supabase
          .from("inventory_transactions")
          .insert({
            blood_bank_id: bloodBankId,
            blood_group: "O+",
            transaction_type: "Expired Removed",
            units: expiringUnits,
            actor: "Lab QA Officer",
            note: expiredNote,
          })
          .select("id, created_at")
          .single();

        if (!txnError && txnRow) {
          expiredTxn = {
            ...expiredTxn,
            id: txnRow.id,
            timestamp: new Date(txnRow.created_at).toLocaleString(),
          };
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : "Failed to remove expired units.");
        return;
      }
    }

    setInventory(updatedInventory);
    setTransactions((prev) => [expiredTxn, ...prev]);
    setFeedback(`Removed ${expiringUnits} expiring units from active inventory.`);
  };

  const handleDispatchRequest = async (reqId: string) => {
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("blood_requests")
        .update({ status: "Dispatched" })
        .eq("id", reqId);
      if (error) throw error;

      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: "Dispatched" } : r))
      );
      setFeedback(`Request ${reqId.slice(0, 8).toUpperCase()} marked as Dispatched.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update request.";
      setFeedback(message);
    }
  };

  const pageTitle =
    activeTab === "inventory"
      ? "Blood Inventory"
      : activeTab === "requests"
        ? "Hospital Requests"
        : activeTab === "donations"
          ? "Donor Request"
          : activeTab === "profile"
            ? "Blood Bank Profile"
            : activeTab === "alerts"
              ? "Inventory Alert Settings"
              : "Blood Bank Dashboard";

  const pageSubtitle =
    activeTab === "inventory"
      ? "Manage blood group-wise stock levels and expiring units"
      : activeTab === "requests"
        ? "Review and dispatch incoming hospital blood requests"
        : activeTab === "donations"
          ? "Review registered blood donors available for donation"
          : activeTab === "profile"
            ? "View and update your registered blood bank details"
            : activeTab === "alerts"
              ? "Configure low-stock, expiry, and hospital request alerts"
              : "Overview of blood stock, incoming requests, and transactions";

  return (
    <DashboardShell
      title={pageTitle}
      subtitle={pageSubtitle}
      roleLabel="Blood Bank Portal"
    >
      {feedback && (
        <Alert
          variant="success"
          description={feedback}
          className="mb-6"
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Blood Bank Profile & Inventory Alert Settings */}
      {(activeTab === "profile" || activeTab === "alerts") && (
        <div className="space-y-6">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => router.push("/blood-bank-dashboard?tab=profile")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "profile"
                  ? "bg-[#C62828] text-white"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              Blood Bank Profile
            </button>
            <button
              type="button"
              onClick={() => router.push("/blood-bank-dashboard?tab=alerts")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "alerts"
                  ? "bg-[#C62828] text-white"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              Inventory Alert Settings
            </button>
          </div>

          {activeTab === "profile" && fullBankProfile ? (
            <BloodBankProfileSection
              profile={fullBankProfile}
              onUpdated={(updated) => setFullBankProfile(updated)}
            />
          ) : (
            <InventoryAlertSettingsSection bloodBankId={bloodBankId} />
          )}
        </div>
      )}

      {/* KPI Cards (Overview only) */}
      {activeTab === "overview" && (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Blood Units</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">{totalUnits}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <Droplet className="h-6 w-6 fill-current" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Available Units</p>
              <p className="mt-1 text-3xl font-bold text-[#16A34A]">
                {totalUnits - expiringUnits}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Low Stock Alerts</p>
              <p className="mt-1 text-3xl font-bold text-[#F59E0B]">{lowStockCount}</p>
              <p className="text-xs text-slate-400 mt-0.5">Groups below threshold</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#F59E0B]">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Expiring Soon</p>
              <p className="mt-1 text-3xl font-bold text-[#DC2626]">{expiringUnits}</p>
              <p className="text-xs text-slate-400 mt-0.5">Within 48 hours</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <Trash2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>
      )}

      {/* Blood Group-wise Inventory Table & Visual Indicators */}
      {activeTab === "overview" && (
      <Card className="mt-6">
        <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Blood Group-Wise Inventory</CardTitle>
            <CardDescription>
              Visual stock indicators and quick stock management
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setModalMode("update");
              setUnitsInput("20");
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Update Stock Level
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Blood Group</th>
                  <th className="py-3 px-3">Available Units</th>
                  <th className="py-3 px-3 w-48">Stock Level</th>
                  <th className="py-3 px-3">Expiring</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.map((item) => {
                  const status = getAvailabilityStatus(item.unitsAvailable);
                  const pct = Math.min(100, Math.round((item.unitsAvailable / 50) * 100));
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
                      <td className="py-3.5 px-3 text-slate-600">
                        {item.expiringSoon > 0 ? (
                          <span className="font-semibold text-[#DC2626]">
                            {item.expiringSoon} units
                          </span>
                        ) : (
                          "0"
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <Badge variant={getAvailabilityBadgeVariant(status)}>
                          {status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedGroup(item.bloodGroup);
                            setUnitsInput(String(item.unitsAvailable));
                            setModalMode("update");
                          }}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      )}

      {/* Incoming Requests + Recent Inventory Transactions */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {(activeTab === "overview" || activeTab === "requests") && (
        <Card className={activeTab === "requests" ? "lg:col-span-12" : "lg:col-span-6"}>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Incoming Blood Requests</CardTitle>
            <CardDescription>Hospital & patient requests awaiting dispatch</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {req.id}
                    </span>
                    <Badge variant="primary">
                      {req.bloodGroup} • {req.unitsRequired}u
                    </Badge>
                    <Badge variant={getPriorityBadgeVariant(req.priority)}>
                      {req.priority}
                    </Badge>
                  </div>
                  <p className="mt-1.5 font-semibold text-[#1E293B]">
                    {req.hospitalName} ({req.city})
                  </p>
                  <p className="text-xs text-slate-500">Patient: {req.patientName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={getRequestStatusBadgeVariant(req.status)}>
                    {req.status}
                  </Badge>
                  {req.status === "Pending" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleDispatchRequest(req.id)}
                    >
                      Dispatch
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        )}

        {activeTab === "overview" && (
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Recent Inventory Transactions</CardTitle>
            <CardDescription>Audit log of stock additions, dispatches & removals</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-2">Time</th>
                    <th className="py-2.5 px-2">Group</th>
                    <th className="py-2.5 px-2">Type</th>
                    <th className="py-2.5 pl-2 text-right">Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                        No inventory transactions recorded yet. Use Update Stock Level or Add Stock to log changes.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((txn) => (
                      <tr key={txn.id}>
                        <td className="py-3 pr-2">
                          <p className="text-xs font-medium text-[#1E293B]">{txn.timestamp}</p>
                          <p className="text-[11px] text-slate-400">{txn.note}</p>
                        </td>
                        <td className="py-3 px-2 font-bold text-[#C62828]">
                          {txn.bloodGroup}
                        </td>
                        <td className="py-3 px-2">
                          <Badge
                            variant={
                              txn.type === "Added"
                                ? "success"
                                : txn.type === "Expired Removed"
                                ? "danger"
                                : "info"
                            }
                          >
                            {txn.type}
                          </Badge>
                        </td>
                        <td className="py-3 pl-2 text-right font-semibold text-[#1E293B]">
                          {txn.type === "Added" ? `+${txn.units}` : txn.units}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        )}
      </div>

      {/* Donor Requests (Donations Tab) */}
      {activeTab === "donations" && (
        <Card className="mt-6">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Donor Requests</CardTitle>
            <CardDescription>
              Registered blood donors and real-time availability status ({donors.length} total)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {donors.length === 0 ? (
              <p className="text-sm text-slate-500">No donor requests found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="pb-3 pr-4">Donor Name</th>
                      <th className="pb-3 pr-4">Blood Group</th>
                      <th className="pb-3 pr-4">Weight</th>
                      <th className="pb-3 pr-4">City</th>
                      <th className="pb-3 pr-4">Mobile</th>
                      <th className="pb-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {donors.map((donor) => (
                      <tr key={donor.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-semibold text-[#1E293B]">
                          {donor.fullName}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant="danger">{donor.bloodGroup}</Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">
                          {donor.weight ? `${donor.weight} kg` : "—"}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">{donor.city}</td>
                        <td className="py-3.5 pr-4 text-slate-600">{donor.mobile}</td>
                        <td className="py-3.5 text-right">
                          <Badge
                            variant={
                              donor.availabilityStatus === "available"
                                ? "success"
                                : donor.availabilityStatus === "temporarily_unavailable"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {donor.availabilityStatus === "available"
                              ? "Available"
                              : donor.availabilityStatus === "temporarily_unavailable"
                              ? "Temporarily Unavailable"
                              : "Unavailable"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add / Update Stock Modal */}
      <Modal
        isOpen={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={modalMode === "add" ? "Add Blood Stock" : "Update Blood Stock"}
        subtitle="Update blood group inventory (Sample frontend state)"
      >
        <form onSubmit={handleSaveStock} className="space-y-4">
          <Select
            label="Blood Group"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value as BloodGroup)}
            options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
          />
          <Input
            label={modalMode === "add" ? "Units to Add" : "New Total Units"}
            type="number"
            min={0}
            value={unitsInput}
            onChange={(e) => setUnitsInput(e.target.value)}
            required
          />
          <Input
            label="Transaction Note"
            placeholder="e.g., Voluntary blood drive batch #22"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Inventory
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}

export default function BloodBankDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
          Loading BloodBank Dashboard...
        </div>
      }
    >
      <BloodBankDashboardContent />
    </Suspense>
  );
}
