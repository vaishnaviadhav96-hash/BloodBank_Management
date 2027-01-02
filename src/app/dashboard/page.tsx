"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  User,
  Droplet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  getPriorityBadgeVariant,
  getRequestStatusBadgeVariant,
} from "@/lib/utils";
import { RequestStatus } from "@/types";
import { getSupabaseClient } from "@/lib/supabase";
import {
  HospitalProfileData,
  HospitalProfileSection,
} from "@/components/hospital/HospitalProfileSection";
import { NotificationSettingsSection } from "@/components/hospital/NotificationSettingsSection";
import { HospitalBloodInventorySection } from "@/components/hospital/HospitalBloodInventorySection";

interface HospitalDashboardProfile {
  hospitalId: string | null;
  userId: string;
  hospitalName: string;
  licenseId: string;
  email: string;
  mobile: string;
  location: string;
  verificationStatus: string;
  verificationRemark: string | null;
}

interface LiveBloodRequest {
  id: string;
  patientName: string;
  hospitalName: string;
  city: string;
  bloodGroup: string;
  unitsRequired: number;
  priority: "Critical" | "High" | "Standard";
  status: RequestStatus;
}

interface LiveDonor {
  id: string;
  fullName: string;
  bloodGroup: string;
  weight: number | null;
  available: boolean;
  eligibilityStatus: string;
  mobile: string;
  city: string;
}

function HospitalDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "overview";
  const [statusFilter, setStatusFilter] = useState<"All" | RequestStatus>("All");
  const [donorBloodFilter, setDonorBloodFilter] = useState<string>("All");
  const [hospitalProfile, setHospitalProfile] = useState<HospitalDashboardProfile | null>(null);
  const [fullHospitalProfile, setFullHospitalProfile] = useState<HospitalProfileData | null>(null);
  const [requests, setRequests] = useState<LiveBloodRequest[]>([]);
  const [donors, setDonors] = useState<LiveDonor[]>([]);
  const [bloodBanks, setBloodBanks] = useState<
    Array<{ id: string; name: string; license: string; capacity: string }>
  >([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [reuploadFile, setReuploadFile] = useState<File | null>(null);
  const [reuploadError, setReuploadError] = useState<string | null>(null);
  const [reuploadSuccess, setReuploadSuccess] = useState<string | null>(null);
  const [isReuploading, setIsReuploading] = useState(false);

  useEffect(() => {
    const loadHospitalData = async () => {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          router.replace("/login");
          return;
        }

        const [{ data: profile }, { data: hospital }, { data: requestsData }, { data: donorsData }, { data: banksData }] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, email, mobile, address, city, role")
            .eq("id", session.user.id)
            .single(),
          supabase
            .from("hospitals")
            .select(
              "id, hospital_name, registration_license_id, licence_number, hospital_email, hospital_contact, blood_group, blood_groups_available, licence_document_path, verification_status, verification_remark"
            )
            .eq("user_id", session.user.id)
            .single(),
          supabase
            .from("blood_requests")
            .select("id, patient_name, hospital_name, city, blood_group, units_required, priority, status")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("donor_profiles")
            .select("id, blood_group, weight, available, eligibility_status, profiles(full_name, mobile, city)")
            .order("created_at", { ascending: false }),
          supabase
            .from("blood_banks")
            .select("id, blood_bank_name, fda_license_number, cold_storage_capacity")
            .eq("verification_status", "approved")
            .order("blood_bank_name"),
        ]);

        if (banksData) {
          setBloodBanks(
            banksData.map((b) => ({
              id: b.id,
              name: b.blood_bank_name,
              license: b.fda_license_number,
              capacity: b.cold_storage_capacity ?? "Standard",
            }))
          );
        }

        if (donorsData) {
          setDonors(
            donorsData.map((d) => {
              const p = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
              return {
                id: d.id,
                fullName: p?.full_name ?? "Donor",
                bloodGroup: d.blood_group,
                weight: d.weight,
                available: d.available,
                eligibilityStatus: d.eligibility_status,
                mobile: p?.mobile ?? "N/A",
                city: p?.city ?? "N/A",
              };
            })
          );
        }

        if (requestsData) {
          setRequests(
            requestsData.map((r) => ({
              id: r.id.slice(0, 8).toUpperCase(),
              patientName: r.patient_name,
              hospitalName: r.hospital_name,
              city: r.city ?? "",
              bloodGroup: r.blood_group,
              unitsRequired: r.units_required,
              priority: r.priority,
              status: r.status,
            }))
          );
        }

        const locationParts = [profile?.address, profile?.city].filter(Boolean);
        setHospitalProfile({
          hospitalId: hospital?.id ?? null,
          userId: session.user.id,
          hospitalName: hospital?.hospital_name ?? profile?.full_name ?? "Hospital Account",
          licenseId: hospital?.registration_license_id ?? hospital?.licence_number ?? "N/A",
          email: profile?.email ?? session.user.email ?? "N/A",
          mobile: profile?.mobile ?? "N/A",
          location: locationParts.length > 0 ? locationParts.join(", ") : "N/A",
          verificationStatus: hospital?.verification_status ?? "pending",
          verificationRemark: hospital?.verification_remark ?? null,
        });

        setFullHospitalProfile({
          hospitalId: hospital?.id ?? null,
          userId: session.user.id,
          hospitalName: hospital?.hospital_name ?? profile?.full_name ?? "",
          registrationId: hospital?.registration_license_id ?? "",
          licenseNumber: hospital?.licence_number ?? "",
          hospitalEmail: hospital?.hospital_email ?? profile?.email ?? session.user.email ?? "",
          hospitalContact: hospital?.hospital_contact ?? profile?.mobile ?? "",
          address: profile?.address ?? "",
          city: profile?.city ?? "",
          bloodGroup:
            hospital?.blood_group ??
            (Array.isArray(hospital?.blood_groups_available) &&
            hospital.blood_groups_available.length > 0
              ? hospital.blood_groups_available[0]
              : ""),
          bloodGroupsAvailable: hospital?.blood_groups_available ?? [],
          authorizedName: profile?.full_name ?? "",
          authorizedEmail: profile?.email ?? session.user.email ?? "",
          authorizedMobile: profile?.mobile ?? "",
          verificationStatus: hospital?.verification_status ?? "pending",
          licenceDocumentPath: hospital?.licence_document_path ?? null,
        });
      } catch {
        // Ignore if Supabase is not configured
      } finally {
        setLoadingProfile(false);
      }
    };
    loadHospitalData();
  }, [router]);

  const totalRequests = requests.length;
  const pendingRequests = requests.filter(
    (r) => r.status === "Pending" || r.status === "Matched"
  ).length;
  const completedRequests = requests.filter(
    (r) => r.status === "Completed"
  ).length;

  const filteredRequests = requests.filter(
    (r) => statusFilter === "All" || r.status === statusFilter
  );

  const handleReuploadLicence = async () => {
    if (!reuploadFile || !hospitalProfile?.hospitalId) return;
    setIsReuploading(true);
    setReuploadError(null);
    setReuploadSuccess(null);
    try {
      const supabase = getSupabaseClient();
      const safeName = reuploadFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `${hospitalProfile.userId}/${Date.now()}-${safeName}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("hospital-licences")
        .upload(filePath, reuploadFile);

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from("hospitals")
        .update({
          licence_document_path: uploadData.path,
          verification_status: "pending",
          verification_remark: null,
        })
        .eq("id", hospitalProfile.hospitalId);

      if (updateError) throw updateError;

      setHospitalProfile((prev) =>
        prev ? { ...prev, verificationStatus: "pending", verificationRemark: null } : prev
      );
      setFullHospitalProfile((prev) =>
        prev
          ? {
              ...prev,
              licenceDocumentPath: uploadData.path,
              verificationStatus: "pending",
              verificationRemark: null,
            }
          : prev
      );
      setReuploadFile(null);
      setReuploadSuccess(
        "Hospital Operating Licence resubmitted successfully. Waiting for admin verification."
      );
    } catch (err) {
      setReuploadError(
        err instanceof Error ? err.message : "Failed to resubmit licence document."
      );
    } finally {
      setIsReuploading(false);
    }
  };

  const pageTitle =
    activeTab === "inventory"
      ? "Blood Inventory"
      : activeTab === "donors"
      ? "Registered Donors"
      : activeTab === "requests"
        ? "Request to Blood"
        : activeTab === "profile"
          ? "Hospital Profile"
          : activeTab === "notifications"
            ? "Notification Settings"
            : activeTab === "find-blood"
              ? "Find Blood"
              : "Hospital Dashboard";
  const pageSubtitle =
    activeTab === "inventory"
      ? "View real-time blood group-wise stock across registered blood banks"
      : activeTab === "donors"
      ? "View eligible blood donors registered with your hospital network"
      : activeTab === "requests"
        ? "Track and manage your hospital blood requests"
        : activeTab === "profile"
          ? "View and update your hospital and authorized contact details"
          : activeTab === "notifications"
            ? "Manage your hospital's blood request, donor, and emergency alerts"
            : activeTab === "find-blood"
              ? "Search verified blood banks in the VitalDrop AI network"
              : "Manage hospital blood requests, ER requirements, and emergency activity";

  return (
    <DashboardShell
      title={pageTitle}
      subtitle={pageSubtitle}
      roleLabel="Hospital Portal"
      headerAction={
        activeTab === "requests" ? (
          <Link href="/emergency-request">
            <Button variant="primary" size="sm">
              <AlertCircle className="h-4 w-4" />
              Create Emergency Request
            </Button>
          </Link>
        ) : undefined
      }
    >
      {reuploadSuccess && (
        <Alert
          variant="success"
          description={reuploadSuccess}
          className="mb-6"
          onDismiss={() => setReuploadSuccess(null)}
        />
      )}

      {hospitalProfile?.verificationStatus?.toLowerCase() === "pending" && (
        <Alert
          variant="info"
          title="Verification Pending"
          description="Your Hospital Operating Licence is currently waiting for admin verification."
          className="mb-6"
        />
      )}

      {hospitalProfile?.verificationStatus?.toLowerCase() === "rejected" && (
        <Card className="mb-6 border-red-200 bg-red-50/40">
          <CardHeader>
            <CardTitle className="text-[#C62828]">
              Hospital Licence Verification Rejected
            </CardTitle>
            <CardDescription>
              Reason: {hospitalProfile.verificationRemark ?? "Invalid licence document."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {reuploadError && (
              <Alert variant="danger" description={reuploadError} />
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#1E293B] hover:bg-slate-50">
                <span>Re-upload Hospital Operating Licence</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
                    if (!["jpg", "jpeg", "png", "pdf"].includes(ext)) {
                      setReuploadError("Unsupported format. Please upload JPG, JPEG, PNG, or PDF.");
                      return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      setReuploadError("File size exceeds 5 MB limit.");
                      return;
                    }
                    setReuploadError(null);
                    setReuploadFile(file);
                  }}
                />
              </label>
              {reuploadFile && (
                <span className="text-xs font-medium text-slate-700">
                  Selected: {reuploadFile.name}
                </span>
              )}
              <Button
                variant="primary"
                size="sm"
                disabled={!reuploadFile || isReuploading}
                onClick={handleReuploadLicence}
              >
                {isReuploading ? "Resubmitting..." : "Resubmit for Verification"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "profile" || activeTab === "notifications" ? (
        <div className="space-y-6">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => router.push("/hospital-dashboard?tab=profile")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "profile"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              Hospital Profile
            </button>
            <button
              type="button"
              onClick={() => router.push("/hospital-dashboard?tab=notifications")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "notifications"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              Notification Settings
            </button>
          </div>

          {loadingProfile ? (
            <p className="text-sm text-slate-500">Loading settings...</p>
          ) : activeTab === "profile" && fullHospitalProfile ? (
            <HospitalProfileSection
              profile={fullHospitalProfile}
              onUpdated={(updated) => {
                setFullHospitalProfile(updated);
                setHospitalProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        hospitalName: updated.hospitalName,
                        email: updated.authorizedEmail,
                        mobile: updated.authorizedMobile,
                        location: [updated.address, updated.city].filter(Boolean).join(", "),
                      }
                    : prev
                );
              }}
            />
          ) : (
            <NotificationSettingsSection hospitalId={fullHospitalProfile?.hospitalId ?? null} />
          )}
        </div>
      ) : activeTab === "inventory" ? (
        <HospitalBloodInventorySection />
      ) : activeTab === "find-blood" ? (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Verified Blood Banks</CardTitle>
            <CardDescription>
              Approved blood banks available in the network ({bloodBanks.length} total)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {bloodBanks.length === 0 ? (
              <EmptyState
                title="No verified blood banks found"
                description="Approved blood banks will appear here once verified by an administrator."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {bloodBanks.map((bank) => (
                  <div
                    key={bank.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#1E293B]">{bank.name}</p>
                      <Badge variant="success">Verified</Badge>
                    </div>
                    <p className="text-xs text-slate-500">FDA Licence: {bank.license}</p>
                    <p className="text-xs text-slate-500">Storage Capacity: {bank.capacity}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : activeTab === "donors" ? (
        <Card>
          <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Registered Donors</CardTitle>
              <CardDescription>
                Available blood donors in the network ({donors.length} total)
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setDonorBloodFilter(bg)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    donorBloodFilter === bg
                      ? "bg-[#C62828] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {donors.filter((d) => donorBloodFilter === "All" || d.bloodGroup === donorBloodFilter)
              .length === 0 ? (
              <EmptyState
                title="No registered donors found"
                description="No donors match the selected blood group filter yet."
              />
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
                    {donors
                      .filter(
                        (d) => donorBloodFilter === "All" || d.bloodGroup === donorBloodFilter
                      )
                      .map((donor) => (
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
                            <Badge variant={donor.available ? "success" : "neutral"}>
                              {donor.available ? "Available" : "Unavailable"}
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
      ) : activeTab === "requests" ? (
        <Card>
          <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Live Blood Request Tracking</CardTitle>
              <CardDescription>
                Real-time status of your hospital&apos;s blood requests ({requests.length} total)
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["All", "Pending", "Matched", "Dispatched", "Completed"] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      statusFilter === status
                        ? "bg-[#C62828] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            {filteredRequests.length === 0 ? (
              <EmptyState
                title="No blood requests found"
                description="No blood requests yet. Click 'Create Emergency Request' to submit one."
              />
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((req) => {
                  const steps = ["Pending", "Matched", "Dispatched", "Completed"] as const;
                  const currentIdx = (steps as readonly string[]).indexOf(req.status);
                  return (
                    <div
                      key={req.id}
                      className="rounded-xl border border-slate-200 p-4 transition-colors hover:bg-slate-50/50"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-400">
                              #{req.id}
                            </span>
                            <span className="font-semibold text-[#1E293B]">
                              {req.patientName}
                            </span>
                            <Badge variant="danger">
                              {req.bloodGroup} ({req.unitsRequired}u)
                            </Badge>
                            <Badge variant={getPriorityBadgeVariant(req.priority)}>
                              {req.priority}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {req.hospitalName}
                            {req.city ? ` • ${req.city}` : ""}
                          </p>
                        </div>
                        <Badge variant={getRequestStatusBadgeVariant(req.status)}>
                          {req.status}
                        </Badge>
                      </div>

                      <div className="mt-4 grid grid-cols-4 gap-2">
                        {steps.map((step, idx) => {
                          const reached = idx <= currentIdx;
                          return (
                            <div key={step} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  reached ? "bg-[#C62828]" : "bg-slate-200"
                                }`}
                              />
                              <p
                                className={`text-[11px] font-medium ${
                                  reached ? "text-[#1E293B]" : "text-slate-400"
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
      {/* Welcome Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
            Welcome Back
          </span>
          <h2 className="mt-1 text-2xl font-bold text-[#1E293B]">
            {loadingProfile ? "Loading..." : hospitalProfile?.hospitalName ?? "Hospital Account"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track your emergency blood requests and find verified blood banks nearby.
          </p>
        </div>
      </div>

      {/* KPI Stats */}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Requests</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">{totalRequests}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#1E293B]">
              <FileText className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Pending / Active</p>
              <p className="mt-1 text-3xl font-bold text-[#F59E0B]">{pendingRequests}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#F59E0B]">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Completed Requests</p>
              <p className="mt-1 text-3xl font-bold text-[#16A34A]">{completedRequests}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Profile Info + Recent Activity */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Information */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Registered hospital account summary</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#C62828] font-bold">
                <User className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-[#1E293B]">
                  {loadingProfile ? "Loading..." : hospitalProfile?.hospitalName ?? "Hospital Account"}
                </p>
                <Badge
                  variant={
                    hospitalProfile?.verificationStatus === "approved"
                      ? "success"
                      : hospitalProfile?.verificationStatus === "rejected"
                        ? "danger"
                        : "warning"
                  }
                >
                  {hospitalProfile?.verificationStatus === "approved"
                    ? "Verified Hospital"
                    : hospitalProfile?.verificationStatus ?? "Pending"}
                </Badge>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center gap-2.5 text-slate-600">
                <Droplet className="h-4 w-4 text-[#C62828]" />
                <span>
                  License ID:{" "}
                  <strong className="text-[#1E293B]">
                    {hospitalProfile?.licenseId ?? "—"}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>{hospitalProfile?.email ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{hospitalProfile?.mobile ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>{hospitalProfile?.location ?? "—"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Recent Activity & Requests</CardTitle>
              <CardDescription>Live request tracking log</CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Pending", "Matched", "Dispatched", "Completed"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-[#C62828] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {filteredRequests.length === 0 ? (
              <EmptyState
                title="No blood requests found"
                description="No blood requests yet. Click 'Create Emergency Request' to submit one."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pr-3">ID</th>
                      <th className="py-3 px-3">Patient & Hospital</th>
                      <th className="py-3 px-3">Group</th>
                      <th className="py-3 px-3">Priority</th>
                      <th className="py-3 pl-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-slate-700">
                          {req.id}
                        </td>
                        <td className="py-3.5 px-3">
                          <p className="font-semibold text-[#1E293B]">{req.patientName}</p>
                          <p className="text-xs text-slate-500">
                            {req.hospitalName} • {req.city}
                          </p>
                        </td>
                        <td className="py-3.5 px-3">
                          <Badge variant="primary">
                            {req.bloodGroup} ({req.unitsRequired}u)
                          </Badge>
                        </td>
                        <td className="py-3.5 px-3">
                          <Badge variant={getPriorityBadgeVariant(req.priority)}>
                            {req.priority}
                          </Badge>
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <Badge variant={getRequestStatusBadgeVariant(req.status)}>
                            {req.status}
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
      </div>
        </>
      )}
    </DashboardShell>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
          Loading Hospital Dashboard...
        </div>
      }
    >
      <HospitalDashboardContent />
    </Suspense>
  );
}
