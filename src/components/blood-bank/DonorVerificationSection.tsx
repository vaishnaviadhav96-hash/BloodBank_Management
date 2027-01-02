"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";
import { BloodGroup, InventoryTransaction } from "@/types";

export type DonorWorkflowStatus =
  | "available"
  | "request_sent"
  | "confirmed"
  | "donation_completed"
  | "temporarily_unavailable"
  | "deferred"
  | "unavailable";

export interface ManagedDonor {
  id: string;
  fullName: string;
  bloodGroup: BloodGroup;
  weight: number | null;
  available: boolean;
  availabilityStatus: DonorWorkflowStatus;
  lastDonationDate: string | null;
  eligibilityStatus: string | null;
  mobile: string;
  email: string;
  city: string;
}

export interface DonationRecordItem {
  id: string;
  donorProfileId: string;
  donorName: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  bloodBagId: string;
  quantityMl: number;
  unitsCredited: number;
  medicalScreeningResult: "Passed" | "Failed" | "Deferred";
  collectionStatus:
    | "Collected & Accepted"
    | "Collected - Pending Processing"
    | "Incomplete Collection"
    | "Rejected";
  verifiedBy: string;
  inventoryAdded: boolean;
  notes: string | null;
  createdAt: string;
}

interface DonorVerificationSectionProps {
  bloodBankId: string | null;
  staffName: string;
  donors: ManagedDonor[];
  donationRecords: DonationRecordItem[];
  onDonorStatusChanged: (donorId: string, status: DonorWorkflowStatus, lastDonationDate?: string) => void;
  onDonationRecorded: (record: DonationRecordItem) => void;
  onInventoryUpdated: (payload: {
    bloodGroup: BloodGroup;
    unitsAvailable: number;
    expiringSoon: number;
    createdAt: string;
    transaction?: InventoryTransaction;
  }) => void;
}

const STATUS_META: Record<
  DonorWorkflowStatus,
  { label: string; variant: "success" | "warning" | "danger" | "info" | "neutral" }
> = {
  available: { label: "Available", variant: "success" },
  request_sent: { label: "Request Sent", variant: "info" },
  confirmed: { label: "Confirmed", variant: "info" },
  donation_completed: { label: "Donation Completed", variant: "success" },
  temporarily_unavailable: { label: "Temporarily Unavailable", variant: "warning" },
  deferred: { label: "Deferred", variant: "danger" },
  unavailable: { label: "Unavailable", variant: "danger" },
};

const FILTER_OPTIONS: Array<{ key: "all" | DonorWorkflowStatus; label: string }> = [
  { key: "all", label: "All Donors" },
  { key: "available", label: "Available" },
  { key: "request_sent", label: "Request Sent" },
  { key: "confirmed", label: "Confirmed" },
  { key: "donation_completed", label: "Donation Completed" },
  { key: "temporarily_unavailable", label: "Temporarily Unavailable" },
  { key: "deferred", label: "Deferred" },
];

const MANUAL_STATUS_OPTIONS: Array<{ label: string; value: DonorWorkflowStatus }> = [
  { label: "Available", value: "available" },
  { label: "Request Sent", value: "request_sent" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Temporarily Unavailable", value: "temporarily_unavailable" },
  { label: "Deferred", value: "deferred" },
];

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function DonorVerificationSection({
  bloodBankId,
  staffName,
  donors,
  donationRecords,
  onDonorStatusChanged,
  onDonationRecorded,
  onInventoryUpdated,
}: DonorVerificationSectionProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | DonorWorkflowStatus>("all");
  const [feedback, setFeedback] = useState<{ type: "success" | "danger" | "info"; text: string } | null>(null);

  const [detailsDonor, setDetailsDonor] = useState<ManagedDonor | null>(null);
  const [contactDonor, setContactDonor] = useState<ManagedDonor | null>(null);
  const [statusDonor, setStatusDonor] = useState<ManagedDonor | null>(null);
  const [nextStatus, setNextStatus] = useState<DonorWorkflowStatus>("available");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [verifyDonor, setVerifyDonor] = useState<ManagedDonor | null>(null);
  const [donationDate, setDonationDate] = useState(getTodayDate());
  const [bloodBagId, setBloodBagId] = useState("");
  const [quantityMl, setQuantityMl] = useState("450");
  const [screeningResult, setScreeningResult] = useState<"Passed" | "Failed" | "Deferred">("Passed");
  const [collectionStatus, setCollectionStatus] = useState<DonationRecordItem["collectionStatus"]>(
    "Collected & Accepted"
  );
  const [verifiedBy, setVerifiedBy] = useState(staffName || "Blood Bank Officer");
  const [verifyNotes, setVerifyNotes] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: donors.length };
    for (const d of donors) {
      counts[d.availabilityStatus] = (counts[d.availabilityStatus] ?? 0) + 1;
    }
    return counts;
  }, [donors]);

  const filteredDonors = useMemo(() => {
    if (statusFilter === "all") return donors;
    return donors.filter((d) => d.availabilityStatus === statusFilter);
  }, [donors, statusFilter]);

  const donorHistoryForDetails = useMemo(() => {
    if (!detailsDonor) return [];
    return donationRecords.filter((r) => r.donorProfileId === detailsDonor.id);
  }, [detailsDonor, donationRecords]);

  const openVerifyModal = (donor: ManagedDonor) => {
    setVerifyDonor(donor);
    setDonationDate(getTodayDate());
    setBloodBagId(`BAG-${Date.now().toString(36).toUpperCase()}`);
    setQuantityMl("450");
    setScreeningResult("Passed");
    setCollectionStatus("Collected & Accepted");
    setVerifiedBy(staffName || "Blood Bank Officer");
    setVerifyNotes("");
    setVerifyError(null);
  };

  const handleUpdateDonorStatus = async (donor: ManagedDonor, targetStatus: DonorWorkflowStatus) => {
    if (updatingStatus) return;
    if (targetStatus === "donation_completed") {
      setFeedback({
        type: "info",
        text: "Use Verify Donation to mark a donor as Donation Completed after actual blood collection.",
      });
      return;
    }

    setUpdatingStatus(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("donor_profiles")
        .update({
          availability_status: targetStatus,
          available: targetStatus === "available",
        })
        .eq("id", donor.id);

      if (error) throw error;

      onDonorStatusChanged(donor.id, targetStatus);
      setFeedback({
        type: "success",
        text: `Updated ${donor.fullName}'s status to ${STATUS_META[targetStatus].label}.`,
      });
      setStatusDonor(null);
      setContactDonor(null);
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to update donor status.",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleVerifyDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyDonor || isVerifying) return;

    const cleanBagId = bloodBagId.trim().toUpperCase();
    const cleanVerifier = verifiedBy.trim();
    const qty = Math.floor(Number(quantityMl));

    if (!cleanBagId) {
      setVerifyError("Blood Bag ID is required and must be unique.");
      return;
    }
    if (!cleanVerifier) {
      setVerifyError("Verified By is required.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0 || qty > 600) {
      setVerifyError("Collected quantity must be between 1 and 600 ml.");
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const supabase = getSupabaseClient();
      const { data: rpcResult, error: rpcError } = await supabase.rpc(
        "verify_donor_donation",
        {
          p_donor_profile_id: verifyDonor.id,
          p_blood_bank_id: bloodBankId,
          p_blood_group: verifyDonor.bloodGroup,
          p_donation_date: donationDate,
          p_blood_bag_id: cleanBagId,
          p_quantity_ml: qty,
          p_medical_screening_result: screeningResult,
          p_collection_status: collectionStatus,
          p_verified_by: cleanVerifier,
          p_notes: verifyNotes.trim() || null,
        }
      );

      if (rpcError) throw rpcError;

      const res = rpcResult as {
        id: string;
        donor_profile_id: string;
        blood_group: BloodGroup;
        donation_date: string;
        blood_bag_id: string;
        quantity_ml: number;
        units_credited: number;
        medical_screening_result: "Passed" | "Failed" | "Deferred";
        collection_status: DonationRecordItem["collectionStatus"];
        verified_by: string;
        inventory_added: boolean;
        notes: string | null;
        created_at: string;
        donor_status: DonorWorkflowStatus;
        donation_completed: boolean;
        inventory_result?: {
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
        } | null;
      };

      const newRecord: DonationRecordItem = {
        id: res.id,
        donorProfileId: res.donor_profile_id,
        donorName: verifyDonor.fullName,
        bloodGroup: res.blood_group,
        donationDate: res.donation_date,
        bloodBagId: res.blood_bag_id,
        quantityMl: res.quantity_ml,
        unitsCredited: res.units_credited,
        medicalScreeningResult: res.medical_screening_result,
        collectionStatus: res.collection_status,
        verifiedBy: res.verified_by,
        inventoryAdded: res.inventory_added,
        notes: res.notes,
        createdAt: res.created_at,
      };

      onDonationRecorded(newRecord);

      if (res.donation_completed) {
        onDonorStatusChanged(verifyDonor.id, "donation_completed", res.donation_date);
      } else if (res.donor_status === "deferred") {
        onDonorStatusChanged(verifyDonor.id, "deferred");
      }

      if (res.inventory_added && res.inventory_result) {
        const inv = res.inventory_result;
        onInventoryUpdated({
          bloodGroup: inv.blood_group,
          unitsAvailable: inv.units_available,
          expiringSoon: inv.expiring_soon,
          createdAt: inv.created_at,
          transaction: {
            id: inv.transaction_id,
            timestamp: new Date(inv.created_at).toLocaleString(),
            bloodGroup: inv.blood_group,
            type: inv.transaction_type,
            units: inv.units,
            quantityDelta: inv.quantity_delta,
            balanceAfter: inv.balance_after,
            referenceId: inv.reference_id,
            actor: inv.actor,
            note: inv.note,
          },
        });
      }

      setFeedback({
        type: "success",
        text: res.inventory_added
          ? `Verified donation for ${verifyDonor.fullName} (Bag ${res.blood_bag_id}). Marked as Donation Completed and added +${res.units_credited} unit of ${res.blood_group} to inventory.`
          : `Recorded verification for ${verifyDonor.fullName} (Bag ${res.blood_bag_id}). Inventory was NOT updated because screening/collection was not accepted.`,
      });
      setVerifyDonor(null);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Failed to verify donation.");
    } finally {
      setIsVerifying(false);
    }
  };

  const willCreditInventory =
    screeningResult === "Passed" && collectionStatus === "Collected & Accepted";

  return (
    <div className="mt-6 space-y-6">
      {feedback && (
        <Alert
          variant={feedback.type}
          description={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Donor List + Status Filters */}
      <Card>
        <CardHeader className="border-b border-slate-100 space-y-4">
          <div>
            <CardTitle>Donor Requests & Verification</CardTitle>
            <CardDescription>
              Availability does not indicate a completed donation. Only verified blood collections update inventory ({donors.length} total donors).
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.key;
              const count = statusCounts[opt.key] ?? 0;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFilter(opt.key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#C62828] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label} ({count})
                </button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {filteredDonors.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No donors found for the selected status filter.
            </p>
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
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDonors.map((donor) => {
                    const meta = STATUS_META[donor.availabilityStatus] ?? STATUS_META.available;
                    return (
                      <tr key={donor.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#1E293B]">{donor.fullName}</p>
                          {donor.lastDonationDate && (
                            <p className="text-[11px] text-slate-400">
                              Last donated: {donor.lastDonationDate}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant="danger">{donor.bloodGroup}</Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">
                          {donor.weight ? `${donor.weight} kg` : "—"}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">{donor.city}</td>
                        <td className="py-3.5 pr-4 text-slate-600">{donor.mobile}</td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDetailsDonor(donor)}
                              title="View Details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setContactDonor(donor)}
                              title="Contact Donor"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              Contact
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setStatusDonor(donor);
                                setNextStatus(
                                  donor.availabilityStatus === "donation_completed"
                                    ? "available"
                                    : donor.availabilityStatus
                                );
                              }}
                              title="Update Status"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Status
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => openVerifyModal(donor)}
                              title="Verify Donation"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verify Donation
                            </Button>
                          </div>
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

      {/* Verified Donation History Section */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-[#C62828]" />
            <div>
              <CardTitle>Donation History</CardTitle>
              <CardDescription>
                Permanent verified donation records ({donationRecords.length} total)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {donationRecords.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No verified donations recorded yet. Click Verify Donation on a donor after actual blood collection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-3">Date</th>
                    <th className="pb-3 pr-3">Donor</th>
                    <th className="pb-3 pr-3">Group</th>
                    <th className="pb-3 pr-3">Blood Bag ID</th>
                    <th className="pb-3 pr-3">Quantity</th>
                    <th className="pb-3 pr-3">Screening</th>
                    <th className="pb-3 pr-3">Collection</th>
                    <th className="pb-3 pr-3">Verified By</th>
                    <th className="pb-3 text-right">Inventory</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donationRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 text-xs font-medium text-[#1E293B]">
                        {rec.donationDate}
                      </td>
                      <td className="py-3 pr-3 font-semibold text-[#1E293B]">
                        {rec.donorName}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge variant="danger">{rec.bloodGroup}</Badge>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-700">
                        {rec.bloodBagId}
                      </td>
                      <td className="py-3 pr-3 text-slate-700">{rec.quantityMl} ml</td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            rec.medicalScreeningResult === "Passed"
                              ? "success"
                              : rec.medicalScreeningResult === "Deferred"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {rec.medicalScreeningResult}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            rec.collectionStatus === "Collected & Accepted"
                              ? "success"
                              : rec.collectionStatus === "Collected - Pending Processing"
                              ? "info"
                              : "danger"
                          }
                        >
                          {rec.collectionStatus}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3 text-xs text-slate-600">{rec.verifiedBy}</td>
                      <td className="py-3 text-right">
                        {rec.inventoryAdded ? (
                          <Badge variant="success">+{rec.unitsCredited} unit</Badge>
                        ) : (
                          <Badge variant="neutral">Not Added</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Details Modal */}
      <Modal
        isOpen={detailsDonor !== null}
        onClose={() => setDetailsDonor(null)}
        title={detailsDonor?.fullName ?? "Donor Details"}
        subtitle={detailsDonor ? `Donor ID: ${detailsDonor.id}` : undefined}
      >
        {detailsDonor && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">Blood Group</p>
                <p className="mt-0.5 font-bold text-[#C62828]">{detailsDonor.bloodGroup}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">Current Status</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {STATUS_META[detailsDonor.availabilityStatus]?.label ?? "Available"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">Weight</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {detailsDonor.weight ? `${detailsDonor.weight} kg` : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">Last Donation Date</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">
                  {detailsDonor.lastDonationDate ?? "No verified donation yet"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">City</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">{detailsDonor.city}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-400">Mobile</p>
                <p className="mt-0.5 font-semibold text-[#1E293B]">{detailsDonor.mobile}</p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Donor Verification History ({donorHistoryForDetails.length})
              </p>
              {donorHistoryForDetails.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No verified donation records for this donor yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {donorHistoryForDetails.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#1E293B]">
                          {h.donationDate} • {h.bloodBagId}
                        </p>
                        <p className="text-slate-500">
                          {h.quantityMl} ml • {h.medicalScreeningResult} • {h.collectionStatus}
                        </p>
                      </div>
                      <Badge variant={h.inventoryAdded ? "success" : "neutral"}>
                        {h.inventoryAdded ? `+${h.unitsCredited} unit` : "Not Added"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Contact Donor Modal */}
      <Modal
        isOpen={contactDonor !== null}
        onClose={() => setContactDonor(null)}
        title={`Contact ${contactDonor?.fullName ?? "Donor"}`}
        subtitle="Reaching out to a donor does not mark a donation or update inventory."
      >
        {contactDonor && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-center gap-2 text-[#1E293B]">
                <Phone className="h-4 w-4 text-[#C62828]" />
                <a href={`tel:${contactDonor.mobile}`} className="font-medium hover:underline">
                  {contactDonor.mobile}
                </a>
              </div>
              <div className="flex items-center gap-2 text-[#1E293B]">
                <Mail className="h-4 w-4 text-[#C62828]" />
                <span className="font-medium">{contactDonor.email || "Not provided"}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setContactDonor(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                disabled={updatingStatus}
                onClick={() => handleUpdateDonorStatus(contactDonor, "request_sent")}
              >
                {updatingStatus ? "Updating..." : "Mark as Request Sent"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Update Status Modal */}
      <Modal
        isOpen={statusDonor !== null}
        onClose={() => setStatusDonor(null)}
        title={`Update Status — ${statusDonor?.fullName ?? ""}`}
        subtitle="To mark a donor as Donation Completed, use Verify Donation after collection."
      >
        {statusDonor && (
          <div className="space-y-4">
            <Select
              label="Donor Status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as DonorWorkflowStatus)}
              options={MANUAL_STATUS_OPTIONS}
            />
            <Alert
              variant="info"
              description="Changing donor status does NOT add blood units to inventory."
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStatusDonor(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={updatingStatus}
                onClick={() => handleUpdateDonorStatus(statusDonor, nextStatus)}
              >
                {updatingStatus ? "Saving..." : "Save Status"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Verify Donation Modal */}
      <Modal
        isOpen={verifyDonor !== null}
        onClose={() => {
          if (!isVerifying) {
            setVerifyDonor(null);
            setVerifyError(null);
          }
        }}
        title="Verify Blood Donation"
        subtitle="Record actual blood collection verified by authorized staff."
      >
        {verifyDonor && (
          <form onSubmit={handleVerifyDonation} className="space-y-3.5">
            {verifyError && <Alert variant="danger" description={verifyError} />}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Donor Name"
                value={verifyDonor.fullName}
                disabled
              />
              <Input
                label="Donor ID"
                value={verifyDonor.id.slice(0, 8).toUpperCase()}
                disabled
              />
              <Input
                label="Blood Group"
                value={verifyDonor.bloodGroup}
                disabled
              />
              <Input
                label="Donation Date"
                type="date"
                value={donationDate}
                disabled={isVerifying}
                onChange={(e) => setDonationDate(e.target.value)}
                required
              />
              <Input
                label="Blood Bag ID (Unique)"
                placeholder="e.g., BAG-2027-0001"
                value={bloodBagId}
                disabled={isVerifying}
                onChange={(e) => {
                  setBloodBagId(e.target.value);
                  setVerifyError(null);
                }}
                required
              />
              <Input
                label="Collected Blood Quantity (ml)"
                type="number"
                min={1}
                max={600}
                value={quantityMl}
                disabled={isVerifying}
                onChange={(e) => {
                  setQuantityMl(e.target.value);
                  setVerifyError(null);
                }}
                required
              />
              <Select
                label="Medical Screening Result"
                value={screeningResult}
                disabled={isVerifying}
                onChange={(e) =>
                  setScreeningResult(e.target.value as "Passed" | "Failed" | "Deferred")
                }
                options={[
                  { label: "Passed", value: "Passed" },
                  { label: "Failed", value: "Failed" },
                  { label: "Deferred", value: "Deferred" },
                ]}
              />
              <Select
                label="Collection Status"
                value={collectionStatus}
                disabled={isVerifying}
                onChange={(e) =>
                  setCollectionStatus(e.target.value as DonationRecordItem["collectionStatus"])
                }
                options={[
                  { label: "Collected & Accepted", value: "Collected & Accepted" },
                  {
                    label: "Collected - Pending Processing",
                    value: "Collected - Pending Processing",
                  },
                  { label: "Incomplete Collection", value: "Incomplete Collection" },
                  { label: "Rejected", value: "Rejected" },
                ]}
              />
            </div>

            <Input
              label="Verified By"
              placeholder="Authorized staff name"
              value={verifiedBy}
              disabled={isVerifying}
              onChange={(e) => setVerifiedBy(e.target.value)}
              required
            />
            <Input
              label="Notes (Optional)"
              placeholder="Optional lab or collection remarks"
              value={verifyNotes}
              disabled={isVerifying}
              onChange={(e) => setVerifyNotes(e.target.value)}
            />

            <Alert
              variant={willCreditInventory ? "success" : "warning"}
              description={
                willCreditInventory
                  ? `This will permanently record the donation, mark ${verifyDonor.fullName} as Donation Completed, update Last Donation Date, and add +1 unit of ${verifyDonor.bloodGroup} to inventory.`
                  : "Because screening did not Pass or collection is not Accepted, this record will be saved WITHOUT marking Donation Completed and WITHOUT adding stock to inventory."
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={isVerifying}
                onClick={() => {
                  setVerifyDonor(null);
                  setVerifyError(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isVerifying}>
                <CheckCircle2 className="h-4 w-4" />
                {isVerifying ? "Verifying..." : "Confirm & Verify Donation"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
