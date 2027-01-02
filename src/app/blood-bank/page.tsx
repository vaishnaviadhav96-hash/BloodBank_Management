"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Droplet,
  Plus,
  Minus,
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
import {
  DonorVerificationSection,
  DonorWorkflowStatus,
  DonationRecordItem,
  ManagedDonor,
} from "@/components/blood-bank/DonorVerificationSection";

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
  const [donors, setDonors] = useState<ManagedDonor[]>([]);
  const [donationRecords, setDonationRecords] = useState<DonationRecordItem[]>([]);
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
                .select(
                  "id, blood_group, transaction_type, units, quantity_delta, balance_after, reference_id, actor, note, created_at"
                )
                .eq("blood_bank_id", bank.id)
                .order("created_at", { ascending: false })
                .limit(25),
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
                  quantityDelta: t.quantity_delta ?? undefined,
                  balanceAfter: t.balance_after ?? undefined,
                  referenceId: t.reference_id ?? undefined,
                  actor: t.actor,
                  note: t.note ?? "",
                }))
              );
            }
          }
        }

        const [{ data }, { data: donorsData }, { data: recordsData }] = await Promise.all([
          supabase
            .from("blood_requests")
            .select("id, patient_name, hospital_name, city, blood_group, units_required, priority, status")
            .order("created_at", { ascending: false }),
          supabase
            .from("donor_profiles")
            .select(
              "id, blood_group, weight, available, availability_status, last_donation_date, eligibility_status, profiles(full_name, email, mobile, city)"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("donation_records")
            .select(
              "id, donor_profile_id, blood_group, donation_date, blood_bag_id, quantity_ml, units_credited, medical_screening_result, collection_status, verified_by, inventory_added, notes, created_at, donor_profiles(profiles(full_name))"
            )
            .order("donation_date", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(100),
        ]);

        const validWorkflowStatuses: DonorWorkflowStatus[] = [
          "available",
          "request_sent",
          "confirmed",
          "donation_completed",
          "temporarily_unavailable",
          "deferred",
          "unavailable",
        ];

        const donorNameMap = new Map<string, string>();
        if (donorsData) {
          setDonors(
            donorsData.map((d) => {
              const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
              const name = p?.full_name ?? "Donor";
              donorNameMap.set(d.id, name);
              const rawStatus = d.availability_status as DonorWorkflowStatus;
              const availabilityStatus: DonorWorkflowStatus =
                validWorkflowStatuses.includes(rawStatus)
                  ? rawStatus
                  : d.available
                  ? "available"
                  : "unavailable";
              return {
                id: d.id,
                fullName: name,
                bloodGroup: d.blood_group as BloodGroup,
                weight: d.weight,
                available: d.available,
                availabilityStatus,
                lastDonationDate: d.last_donation_date ?? null,
                eligibilityStatus: d.eligibility_status ?? null,
                mobile: p?.mobile ?? "N/A",
                email: p?.email ?? "",
                city: p?.city ?? "N/A",
              };
            })
          );
        }

        if (recordsData) {
          setDonationRecords(
            recordsData.map((r) => {
              const dp = Array.isArray(r.donor_profiles)
                ? r.donor_profiles[0]
                : r.donor_profiles;
              const prof = dp?.profiles
                ? Array.isArray(dp.profiles)
                  ? dp.profiles[0]
                  : dp.profiles
                : null;
              return {
                id: r.id,
                donorProfileId: r.donor_profile_id,
                donorName:
                  (prof as { full_name?: string } | null)?.full_name ??
                  donorNameMap.get(r.donor_profile_id) ??
                  "Donor",
                bloodGroup: r.blood_group as BloodGroup,
                donationDate: r.donation_date,
                bloodBagId: r.blood_bag_id,
                quantityMl: r.quantity_ml,
                unitsCredited: r.units_credited,
                medicalScreeningResult: r.medical_screening_result as DonationRecordItem["medicalScreeningResult"],
                collectionStatus: r.collection_status as DonationRecordItem["collectionStatus"],
                verifiedBy: r.verified_by,
                inventoryAdded: r.inventory_added,
                notes: r.notes ?? null,
                createdAt: r.created_at,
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
              last_donation_date?: string | null;
            };
            const validStatuses: DonorWorkflowStatus[] = [
              "available",
              "request_sent",
              "confirmed",
              "donation_completed",
              "temporarily_unavailable",
              "deferred",
              "unavailable",
            ];
            const raw = updated.availability_status as DonorWorkflowStatus;
            const nextStatus: DonorWorkflowStatus = validStatuses.includes(raw)
              ? raw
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
                      lastDonationDate:
                        updated.last_donation_date !== undefined
                          ? updated.last_donation_date
                          : d.lastDonationDate,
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

  const [modalMode, setModalMode] = useState<"add" | "issue" | "update" | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>("O+");
  const [unitsInput, setUnitsInput] = useState("5");
  const [noteInput, setNoteInput] = useState("");
  const [modalRefId, setModalRefId] = useState<string>("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSavingStock, setIsSavingStock] = useState(false);
  const [dispatchingRequestId, setDispatchingRequestId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openStockModal = (
    mode: "add" | "issue" | "update",
    group?: BloodGroup,
    initialUnits?: string
  ) => {
    const targetGroup = group ?? selectedGroup;
    setSelectedGroup(targetGroup);
    setModalMode(mode);
    setModalError(null);
    setNoteInput("");
    setModalRefId(
      `TXN-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`
    );
    if (initialUnits !== undefined) {
      setUnitsInput(initialUnits);
    } else if (mode === "add") {
      setUnitsInput("5");
    } else if (mode === "issue") {
      setUnitsInput("1");
    } else {
      const existing = inventory.find((i) => i.bloodGroup === targetGroup);
      setUnitsInput(String(existing?.unitsAvailable ?? 0));
    }
  };

  const totalUnits = inventory.reduce((sum, item) => sum + item.unitsAvailable, 0);
  const expiringUnits = inventory.reduce((sum, item) => sum + item.expiringSoon, 0);
  const lowStockCount = inventory.filter(
    (item) => item.unitsAvailable <= item.minThreshold
  ).length;

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingStock || !modalMode) return;

    const amount = Math.floor(Number(unitsInput));
    if (!Number.isFinite(amount) || amount < 0) {
      setModalError("Please enter a valid non-negative whole number of units.");
      return;
    }

    if ((modalMode === "add" || modalMode === "issue") && amount <= 0) {
      setModalError("Please enter at least 1 unit.");
      return;
    }

    const currentItem = inventory.find((i) => i.bloodGroup === selectedGroup);
    const currentUnits = currentItem?.unitsAvailable ?? 0;

    if (modalMode === "issue" && amount > currentUnits) {
      setModalError(
        `Insufficient stock: only ${currentUnits} unit(s) of ${selectedGroup} available.`
      );
      return;
    }

    const txnType: InventoryTransaction["type"] =
      modalMode === "add" ? "Added" : modalMode === "issue" ? "Issued" : "Adjusted";
    const txnNote =
      noteInput.trim() ||
      (modalMode === "add"
        ? "Manual stock addition"
        : modalMode === "issue"
        ? "Blood units issued"
        : "Stock count updated");

    if (!bloodBankId) {
      setModalError("Blood bank profile is not loaded yet. Please refresh and try again.");
      return;
    }

    setIsSavingStock(true);
    setModalError(null);

    try {
      const supabase = getSupabaseClient();
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        "record_inventory_movement",
        {
          p_blood_bank_id: bloodBankId,
          p_blood_group: selectedGroup,
          p_transaction_type: txnType,
          p_units: amount,
          p_reference_id: modalRefId || null,
          p_actor: "Blood Bank Manager",
          p_note: txnNote,
        }
      );

      if (rpcError) throw rpcError;

      const result = rpcResult as {
        duplicate?: boolean;
        transaction_id: string;
        blood_group: BloodGroup;
        transaction_type: InventoryTransaction["type"];
        units: number;
        quantity_delta: number;
        balance_after: number;
        reference_id: string;
        actor: string;
        note: string;
        created_at: string;
        units_available: number;
        expiring_soon: number;
        threshold: number;
      };

      setInventory((prev) =>
        prev.map((item) => {
          if (item.bloodGroup !== result.blood_group) return item;
          return {
            ...item,
            unitsAvailable: result.units_available,
            expiringSoon: result.expiring_soon,
            minThreshold: result.threshold,
            lastRestocked: new Date(result.created_at).toISOString().slice(0, 10),
          };
        })
      );

      if (!result.duplicate) {
        const savedTxn: InventoryTransaction = {
          id: result.transaction_id,
          timestamp: new Date(result.created_at).toLocaleString(),
          bloodGroup: result.blood_group,
          type: result.transaction_type,
          units: result.units,
          quantityDelta: result.quantity_delta,
          balanceAfter: result.balance_after,
          referenceId: result.reference_id,
          actor: result.actor,
          note: result.note ?? txnNote,
        };
        setTransactions((prev) => [savedTxn, ...prev]);
      }

      setFeedback(
        result.duplicate
          ? `Transaction ${result.reference_id} was already recorded (duplicate prevented).`
          : modalMode === "add"
          ? `Added ${amount} unit(s) to ${selectedGroup}. Available balance: ${result.units_available} units.`
          : modalMode === "issue"
          ? `Issued ${amount} unit(s) of ${selectedGroup}. Remaining balance: ${result.units_available} units.`
          : `Updated ${selectedGroup} stock to ${result.units_available} units.`
      );
      setModalMode(null);
      setNoteInput("");
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to save stock movement.");
    } finally {
      setIsSavingStock(false);
    }
  };

  const handleRemoveExpired = async () => {
    if (isSavingStock) return;
    const expiringItems = inventory.filter((item) => item.expiringSoon > 0);
    if (expiringItems.length === 0) {
      setFeedback("No expired or expiring units to remove.");
      return;
    }

    if (!bloodBankId) {
      setFeedback("Blood bank profile is not loaded yet. Please refresh and try again.");
      return;
    }

    setIsSavingStock(true);
    try {
      const supabase = getSupabaseClient();
      const removedTxns: InventoryTransaction[] = [];
      let totalRemoved = 0;

      for (const item of expiringItems) {
        const refId = `EXP-${Date.now().toString(36).toUpperCase()}-${item.bloodGroup.replace("+", "P").replace("-", "N")}`;
        const { data: rpcResult, error: rpcError } = await supabase.rpc(
          "record_inventory_movement",
          {
            p_blood_bank_id: bloodBankId,
            p_blood_group: item.bloodGroup,
            p_transaction_type: "Expired Removed",
            p_units: item.expiringSoon,
            p_reference_id: refId,
            p_actor: "Lab QA Officer",
            p_note: `Cleared ${item.expiringSoon} expiring unit(s) of ${item.bloodGroup}`,
          }
        );
        if (rpcError) throw rpcError;

        const res = rpcResult as {
          transaction_id: string;
          blood_group: BloodGroup;
          transaction_type: InventoryTransaction["type"];
          units: number;
          quantity_delta: number;
          balance_after: number;
          reference_id: string;
          actor: string;
          note: string;
          created_at: string;
          units_available: number;
          expiring_soon: number;
        };

        totalRemoved += res.units;
        setInventory((prev) =>
          prev.map((inv) =>
            inv.bloodGroup === res.blood_group
              ? {
                  ...inv,
                  unitsAvailable: res.units_available,
                  expiringSoon: res.expiring_soon,
                  lastRestocked: new Date(res.created_at).toISOString().slice(0, 10),
                }
              : inv
          )
        );
        removedTxns.push({
          id: res.transaction_id,
          timestamp: new Date(res.created_at).toLocaleString(),
          bloodGroup: res.blood_group,
          type: res.transaction_type,
          units: res.units,
          quantityDelta: res.quantity_delta,
          balanceAfter: res.balance_after,
          referenceId: res.reference_id,
          actor: res.actor,
          note: res.note,
        });
      }

      if (removedTxns.length > 0) {
        setTransactions((prev) => [...removedTxns, ...prev]);
      }
      setFeedback(`Removed ${totalRemoved} expiring unit(s) from active inventory.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to remove expired units.");
    } finally {
      setIsSavingStock(false);
    }
  };

  const handleDispatchRequest = async (reqId: string) => {
    if (dispatchingRequestId) return;
    if (!bloodBankId) {
      setFeedback("Blood bank profile is not loaded yet. Please refresh and try again.");
      return;
    }

    setDispatchingRequestId(reqId);
    try {
      const supabase = getSupabaseClient();
      const { data: rpcResult, error } = await supabase.rpc("dispatch_blood_request", {
        p_request_id: reqId,
        p_blood_bank_id: bloodBankId,
        p_actor: "Blood Bank Manager",
      });
      if (error) throw error;

      const res = rpcResult as {
        duplicate?: boolean;
        transaction_id: string;
        blood_group: BloodGroup;
        transaction_type: InventoryTransaction["type"];
        units: number;
        quantity_delta: number;
        balance_after: number;
        reference_id: string;
        actor: string;
        note: string;
        created_at: string;
        units_available: number;
        expiring_soon: number;
      };

      setInventory((prev) =>
        prev.map((inv) =>
          inv.bloodGroup === res.blood_group
            ? {
                ...inv,
                unitsAvailable: res.units_available,
                expiringSoon: res.expiring_soon,
                lastRestocked: new Date(res.created_at).toISOString().slice(0, 10),
              }
            : inv
        )
      );

      if (!res.duplicate) {
        setTransactions((prev) => [
          {
            id: res.transaction_id,
            timestamp: new Date(res.created_at).toLocaleString(),
            bloodGroup: res.blood_group,
            type: res.transaction_type,
            units: res.units,
            quantityDelta: res.quantity_delta,
            balanceAfter: res.balance_after,
            referenceId: res.reference_id,
            actor: res.actor,
            note: res.note,
          },
          ...prev,
        ]);
      }

      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: "Dispatched" } : r))
      );
      setFeedback(
        `Request ${reqId.slice(0, 8).toUpperCase()} dispatched. Deducted ${res.units} unit(s) of ${res.blood_group} (remaining: ${res.units_available} units).`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to dispatch request.";
      setFeedback(message);
    } finally {
      setDispatchingRequestId(null);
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

      {/* Welcome Banner (Overview only) */}
      {activeTab === "overview" && (
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
              Welcome Back
            </span>
            <h2 className="mt-1 text-2xl font-bold text-[#1E293B]">
              {fullBankProfile?.bloodBankName || "Blood Bank Account"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor your blood inventory, fulfill incoming hospital requests, and track transactions.
            </p>
          </div>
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
      {activeTab === "inventory" && (
      <Card className="mt-6">
        <CardHeader className="border-b border-slate-100">
          <div>
            <CardTitle>Blood Group-Wise Inventory</CardTitle>
            <CardDescription>
              Visual stock indicators and quick stock management
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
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
                      <td className="py-3.5 px-3">
                        <Badge variant={getAvailabilityBadgeVariant(status)}>
                          {status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isSavingStock}
                            onClick={() => openStockModal("add", item.bloodGroup, "5")}
                          >
                            + Add
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isSavingStock || item.unitsAvailable === 0}
                            onClick={() => openStockModal("issue", item.bloodGroup, "1")}
                          >
                            − Issue
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isSavingStock}
                            onClick={() =>
                              openStockModal(
                                "update",
                                item.bloodGroup,
                                String(item.unitsAvailable)
                              )
                            }
                          >
                            Edit
                          </Button>
                        </div>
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
                      disabled={dispatchingRequestId === req.id}
                      onClick={() => handleDispatchRequest(req.id)}
                    >
                      {dispatchingRequestId === req.id ? "Dispatching..." : "Dispatch"}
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
                    transactions.map((txn) => {
                      const delta =
                        txn.quantityDelta !== undefined
                          ? txn.quantityDelta
                          : txn.type === "Added"
                          ? txn.units
                          : txn.type === "Issued" ||
                            txn.type === "Dispatched" ||
                            txn.type === "Expired Removed"
                          ? -txn.units
                          : null;
                      const formattedDelta =
                        delta === null
                          ? `${txn.units}`
                          : delta > 0
                          ? `+${delta}`
                          : `${delta}`;

                      return (
                        <tr key={txn.id}>
                          <td className="py-3 pr-2">
                            <p className="text-xs font-medium text-[#1E293B]">
                              {txn.timestamp}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {txn.note}
                              {txn.referenceId ? ` • Ref: ${txn.referenceId}` : ""}
                            </p>
                          </td>
                          <td className="py-3 px-2 font-bold text-[#C62828]">
                            {txn.bloodGroup}
                          </td>
                          <td className="py-3 px-2">
                            <Badge
                              variant={
                                txn.type === "Added"
                                  ? "success"
                                  : txn.type === "Expired Removed" ||
                                    txn.type === "Issued" ||
                                    txn.type === "Dispatched"
                                  ? "danger"
                                  : "info"
                              }
                            >
                              {txn.type}
                            </Badge>
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <p
                              className={`font-semibold ${
                                delta !== null && delta > 0
                                  ? "text-[#16A34A]"
                                  : delta !== null && delta < 0
                                  ? "text-[#DC2626]"
                                  : "text-[#1E293B]"
                              }`}
                            >
                              {formattedDelta}
                            </p>
                            {txn.balanceAfter !== undefined && (
                              <p className="text-[11px] text-slate-400">
                                Bal: {txn.balanceAfter}
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        )}
      </div>

      {/* Donor Requests & Verification System (Donations Tab) */}
      {activeTab === "donations" && (
        <DonorVerificationSection
          bloodBankId={bloodBankId}
          staffName={fullBankProfile?.authorizedName || fullBankProfile?.bloodBankName || "Blood Bank Officer"}
          donors={donors}
          donationRecords={donationRecords}
          onDonorStatusChanged={(donorId, status, lastDonationDate) => {
            setDonors((prev) =>
              prev.map((d) =>
                d.id === donorId
                  ? {
                      ...d,
                      availabilityStatus: status,
                      available: status === "available",
                      lastDonationDate: lastDonationDate ?? d.lastDonationDate,
                    }
                  : d
              )
            );
          }}
          onDonationRecorded={(record) => {
            setDonationRecords((prev) => [record, ...prev]);
          }}
          onInventoryUpdated={({ bloodGroup, unitsAvailable, expiringSoon, createdAt, transaction }) => {
            setInventory((prev) =>
              prev.map((inv) =>
                inv.bloodGroup === bloodGroup
                  ? {
                      ...inv,
                      unitsAvailable,
                      expiringSoon,
                      lastRestocked: new Date(createdAt).toISOString().slice(0, 10),
                    }
                  : inv
              )
            );
            if (transaction) {
              setTransactions((prev) => [transaction, ...prev]);
            }
          }}
        />
      )}

      {/* Add / Issue / Update Stock Modal */}
      <Modal
        isOpen={modalMode !== null}
        onClose={() => {
          if (!isSavingStock) {
            setModalMode(null);
            setModalError(null);
          }
        }}
        title={
          modalMode === "add"
            ? "Add Blood Stock"
            : modalMode === "issue"
            ? "Issue Blood Units"
            : "Update Blood Stock"
        }
        subtitle={`Current available balance for ${selectedGroup}: ${
          inventory.find((i) => i.bloodGroup === selectedGroup)?.unitsAvailable ?? 0
        } unit(s)`}
      >
        <form onSubmit={handleSaveStock} className="space-y-4">
          {modalError && <Alert variant="danger" description={modalError} />}
          <Select
            label="Blood Group"
            value={selectedGroup}
            disabled={isSavingStock}
            onChange={(e) => {
              const nextGroup = e.target.value as BloodGroup;
              setSelectedGroup(nextGroup);
              setModalError(null);
              if (modalMode === "update") {
                const existing = inventory.find((i) => i.bloodGroup === nextGroup);
                setUnitsInput(String(existing?.unitsAvailable ?? 0));
              }
            }}
            options={BLOOD_GROUPS.map((bg) => {
              const count = inventory.find((i) => i.bloodGroup === bg)?.unitsAvailable ?? 0;
              return { label: `${bg} (${count} available)`, value: bg };
            })}
          />
          <Input
            label={
              modalMode === "add"
                ? "Units to Add"
                : modalMode === "issue"
                ? "Units to Issue"
                : "New Total Units"
            }
            type="number"
            min={modalMode === "update" ? 0 : 1}
            max={
              modalMode === "issue"
                ? Math.max(
                    0,
                    inventory.find((i) => i.bloodGroup === selectedGroup)?.unitsAvailable ?? 0
                  )
                : undefined
            }
            step={1}
            disabled={isSavingStock}
            value={unitsInput}
            onChange={(e) => {
              setUnitsInput(e.target.value);
              setModalError(null);
            }}
            required
          />
          <Input
            label="Transaction Note / Reference"
            placeholder={
              modalMode === "add"
                ? "e.g., Voluntary blood drive batch #22"
                : modalMode === "issue"
                ? "e.g., Issued to City Hospital ER"
                : "e.g., Physical stock reconciliation"
            }
            disabled={isSavingStock}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
          />
          {modalRefId && (
            <p className="text-[11px] text-slate-400">
              Transaction Reference: <span className="font-mono font-medium">{modalRefId}</span>
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSavingStock}
              onClick={() => {
                setModalMode(null);
                setModalError(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSavingStock}>
              {isSavingStock
                ? "Saving..."
                : modalMode === "add"
                ? "Add Stock"
                : modalMode === "issue"
                ? "Issue Units"
                : "Save Inventory"}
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
