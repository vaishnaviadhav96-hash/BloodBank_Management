"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Users,
  HeartHandshake,
  Hospital,
  Building2,
  FileText,
  Clock,
  CheckCircle2,
  Search,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import {
  PLATFORM_STATS,
  SAMPLE_BLOOD_BANKS,
  SAMPLE_BLOOD_REQUESTS,
  SAMPLE_MONTHLY_DEMAND,
  SAMPLE_PLATFORM_USERS,
} from "@/data/mockData";
import {
  formatNumber,
  getPriorityBadgeVariant,
  getRequestStatusBadgeVariant,
} from "@/lib/utils";
import { PlatformUser } from "@/types";
import { getSupabaseClient } from "@/lib/supabase";

interface VerificationOrg {
  id: string;
  type: "hospital" | "blood_bank";
  name: string;
  licensePrimary: string;
  licenseSecondary: string;
  licence_document_path?: string | null;
  verification_status: "pending" | "approved" | "rejected";
  invalid_attempts: number;
  is_blocked: boolean;
  created_at: string;
}

function AdminDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab =
    tabParam === "hospitals"
      ? "hospitals"
      : tabParam === "blood-banks"
        ? "blood-banks"
        : tabParam === "add-admin"
          ? "add-admin"
          : tabParam === "settings"
            ? "settings"
            : "overview";
  const [authorized, setAuthorized] = useState(false);
  const [users, setUsers] = useState<PlatformUser[]>(SAMPLE_PLATFORM_USERS);
  const [userSearch, setUserSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [orgs, setOrgs] = useState<VerificationOrg[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<{ url: string; name: string; isImage: boolean } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VerificationOrg | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [adminForm, setAdminForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    address: "",
    city: "",
    password: "",
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [adminList, setAdminList] = useState<
    Array<{ id: string; full_name: string; email: string; city: string | null; status: "Active" | "Deactive" }>
  >([]);
  const [adminStatusFilter, setAdminStatusFilter] = useState<"Active" | "Deactive">("Active");
  const [counts, setCounts] = useState({
    totalUsers: 0,
    totalDonors: 0,
    totalHospitals: 0,
    pendingHospitals: 0,
    totalBloodBanks: 0,
    pendingBloodBanks: 0,
  });

  const loadVerifications = async () => {
    setLoadingOrgs(true);
    try {
      const supabase = getSupabaseClient();
      const [{ data: hospitalsData }, { data: banksData }, { data: adminsData }, { count: usersCount }, { count: donorsCount }] =
        await Promise.all([
          supabase
            .from("hospitals")
            .select("id, hospital_name, registration_license_id, licence_number, licence_document_path, verification_status, invalid_attempts, is_blocked, created_at")
            .order("created_at", { ascending: false }),
          supabase
            .from("blood_banks")
            .select("id, blood_bank_name, fda_license_number, cold_storage_capacity, verification_status, invalid_attempts, is_blocked, created_at")
            .order("created_at", { ascending: false }),
          supabase
            .from("profiles")
            .select("id, full_name, email, city")
            .eq("role", "admin")
            .order("created_at", { ascending: false }),
          supabase.from("profiles").select("*", { count: "exact", head: true }),
          supabase.from("donor_profiles").select("*", { count: "exact", head: true }),
        ]);

      if (adminsData) {
        setAdminList(
          adminsData.map((a) => ({
            id: a.id,
            full_name: a.full_name,
            email: a.email,
            city: a.city,
            status: "Active",
          }))
        );
      }

      setCounts({
        totalUsers: usersCount ?? 0,
        totalDonors: donorsCount ?? 0,
        totalHospitals: hospitalsData?.length ?? 0,
        pendingHospitals: (hospitalsData ?? []).filter((h) => h.verification_status === "pending").length,
        totalBloodBanks: banksData?.length ?? 0,
        pendingBloodBanks: (banksData ?? []).filter((b) => b.verification_status === "pending").length,
      });

      const combined: VerificationOrg[] = [
        ...(hospitalsData ?? []).map((h) => ({
          id: h.id,
          type: "hospital" as const,
          name: h.hospital_name,
          licensePrimary: h.registration_license_id,
          licenseSecondary: h.licence_number,
          licence_document_path: h.licence_document_path,
          verification_status: h.verification_status,
          invalid_attempts: h.invalid_attempts ?? 0,
          is_blocked: h.is_blocked ?? false,
          created_at: h.created_at,
        })),
        ...(banksData ?? []).map((b) => ({
          id: b.id,
          type: "blood_bank" as const,
          name: b.blood_bank_name,
          licensePrimary: b.fda_license_number,
          licenseSecondary: b.cold_storage_capacity ?? "N/A",
          verification_status: b.verification_status,
          invalid_attempts: b.invalid_attempts ?? 0,
          is_blocked: b.is_blocked ?? false,
          created_at: b.created_at,
        })),
      ];
      setOrgs(combined);
    } catch {
      // Ignore if Supabase is not configured
    } finally {
      setLoadingOrgs(false);
    }
  };

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          router.replace("/login");
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();

        if (profile?.role !== "admin") {
          if (profile?.role === "hospital") router.replace("/hospital-dashboard");
          else if (profile?.role === "blood_bank") router.replace("/blood-bank-dashboard");
          else if (profile?.role === "donor") router.replace("/donor-dashboard");
          else router.replace("/login");
          return;
        }

        setAuthorized(true);
        loadVerifications();
      } catch {
        router.replace("/login");
      }
    };
    checkAdmin();
  }, [router]);

  const handleOrgVerification = async (
    org: VerificationOrg,
    action: "approve" | "reject",
    reason?: string
  ) => {
    try {
      const supabase = getSupabaseClient();
      const table = org.type === "hospital" ? "hospitals" : "blood_banks";

      if (action === "approve") {
        const { error } = await supabase
          .from(table)
          .update({
            verification_status: "approved",
            verification_remark: null,
            verified_at: new Date().toISOString(),
          })
          .eq("id", org.id);
        if (error) throw error;
        setFeedback(`${org.name} has been approved.`);
      } else {
        const nextAttempts = org.invalid_attempts + 1;
        const blocked = nextAttempts >= 3;
        const remark = reason?.trim() || "Invalid credentials";
        const { error } = await supabase
          .from(table)
          .update({
            verification_status: "rejected",
            verification_remark: remark,
            invalid_attempts: nextAttempts,
            is_blocked: blocked,
          })
          .eq("id", org.id);
        if (error) throw error;
        setFeedback(
          blocked
            ? `${org.name} rejected (${remark}) and blocked after 3 invalid attempts.`
            : `${org.name} rejected (${remark}). Attempt ${nextAttempts}/3.`
        );
      }

      await loadVerifications();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update verification status.";
      setFeedback(message);
    }
  };

  const handleViewDocument = async (path: string, hospitalName: string) => {
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.storage
        .from("hospital-licences")
        .createSignedUrl(path, 300);
      if (error) throw error;
      if (data?.signedUrl) {
        const isImage = /\.(png|jpe?g|gif|webp)$/i.test(path);
        setPreviewDoc({ url: data.signedUrl, name: hospitalName, isImage });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to open licence document.";
      setFeedback(message);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.fullName.trim() || !adminForm.email.trim() || adminForm.password.length < 6) {
      setFeedback("Please enter a valid name, email, and password (at least 6 characters).");
      return;
    }

    setCreatingAdmin(true);
    try {
      const supabase = getSupabaseClient();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: adminForm.email.trim(),
        password: adminForm.password,
        options: {
          data: {
            full_name: adminForm.fullName.trim(),
            role: "admin",
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error("Failed to create admin user.");

      const { error: profileError } = await supabase.from("profiles").insert({
        id: authData.user.id,
        full_name: adminForm.fullName.trim(),
        email: adminForm.email.trim(),
        mobile: adminForm.mobile.trim() || null,
        role: "admin",
        address: adminForm.address.trim() || null,
        city: adminForm.city.trim() || null,
      });

      if (profileError) throw profileError;

      setFeedback(`Admin account created for ${adminForm.email.trim()}.`);
      setAdminForm({ fullName: "", email: "", mobile: "", address: "", city: "", password: "" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create admin account.";
      setFeedback(message);
    } finally {
      setCreatingAdmin(false);
    }
  };

  const hospitalOrgs = orgs.filter((o) => o.type === "hospital");
  const bloodBankOrgs = orgs.filter((o) => o.type === "blood_bank");

  const totalRequests = SAMPLE_BLOOD_REQUESTS.length;
  const pendingRequests = SAMPLE_BLOOD_REQUESTS.filter(
    (r) => r.status === "Pending" || r.status === "Matched"
  ).length;
  const completedRequests = SAMPLE_BLOOD_REQUESTS.filter(
    (r) => r.status === "Completed"
  ).length;

  const filteredUsers = users.filter(
    (u) =>
      !userSearch.trim() ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.city.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.role.toLowerCase().includes(userSearch.toLowerCase())
  );

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        const nextStatus = u.status === "Active" ? "Suspended" : "Active";
        setFeedback(`Updated ${u.name} status to ${nextStatus} (Sample UI state).`);
        return { ...u, status: nextStatus };
      })
    );
  };

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
        Verifying admin access...
      </div>
    );
  }

  const pageMeta =
    activeTab === "hospitals"
      ? {
          title: "Hospital Verification",
          subtitle: "Review hospital registration requests and licence documents",
        }
      : activeTab === "blood-banks"
        ? {
            title: "Blood Bank Verification",
            subtitle: "Review blood bank registration requests and FDA licences",
          }
        : activeTab === "add-admin"
          ? {
              title: "Add Admin",
              subtitle: "Create a new administrator account for the platform",
            }
          : activeTab === "settings"
            ? {
                title: "Admin Settings",
                subtitle: "Registered administrators and their activation status",
              }
            : {
                title: "Admin Dashboard",
                subtitle: "Platform-wide oversight for users, blood banks, requests, and analytics",
              };

  return (
    <DashboardShell
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      roleLabel="System Administrator"
    >
      {feedback && (
        <Alert
          variant="info"
          description={feedback}
          className="mb-6"
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Admin Dashboard Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Users</p>
                  <p className="mt-1 text-2xl font-bold text-[#1E293B]">{counts.totalUsers}</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Users className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="text-sm font-medium text-slate-500">Registered Donors</p>
                  <p className="mt-1 text-2xl font-bold text-[#C62828]">{counts.totalDonors}</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#C62828]">
                  <HeartHandshake className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="text-sm font-medium text-slate-500">Hospitals</p>
                  <p className="mt-1 text-2xl font-bold text-[#1E293B]">{counts.totalHospitals}</p>
                  <p className="text-xs text-amber-600">{counts.pendingHospitals} pending</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Hospital className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="text-sm font-medium text-slate-500">Blood Banks</p>
                  <p className="mt-1 text-2xl font-bold text-[#1E293B]">{counts.totalBloodBanks}</p>
                  <p className="text-xs text-amber-600">{counts.pendingBloodBanks} pending</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Building2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Registration &amp; Verification Statistics</CardTitle>
                <CardDescription>
                  Live breakdown of approved, pending, and rejected/blocked hospitals and blood banks.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        {
                          category: "Hospitals",
                          Approved: hospitalOrgs.filter((h) => h.verification_status === "approved").length,
                          Pending: hospitalOrgs.filter((h) => h.verification_status === "pending" && !h.is_blocked).length,
                          Rejected: hospitalOrgs.filter((h) => h.verification_status === "rejected" || h.is_blocked).length,
                        },
                        {
                          category: "Blood Banks",
                          Approved: bloodBankOrgs.filter((b) => b.verification_status === "approved").length,
                          Pending: bloodBankOrgs.filter((b) => b.verification_status === "pending" && !b.is_blocked).length,
                          Rejected: bloodBankOrgs.filter((b) => b.verification_status === "rejected" || b.is_blocked).length,
                        },
                      ]}
                      margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="category" stroke="#64748B" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#64748B" fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Approved" fill="#16A34A" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Pending" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Rejected" fill="#C62828" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Platform Role Distribution</CardTitle>
                <CardDescription>
                  Proportion of registered Donors, Hospitals, and Blood Banks.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Donors", value: counts.totalDonors },
                          { name: "Hospitals", value: counts.totalHospitals },
                          { name: "Blood Banks", value: counts.totalBloodBanks },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        <Cell fill="#C62828" />
                        <Cell fill="#2563EB" />
                        <Cell fill="#16A34A" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Overall Verification Status</CardTitle>
                <CardDescription>
                  Combined approval status across all hospitals and blood banks.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          {
                            name: "Approved",
                            value: orgs.filter((o) => o.verification_status === "approved").length,
                          },
                          {
                            name: "Pending",
                            value: orgs.filter(
                              (o) => o.verification_status === "pending" && !o.is_blocked
                            ).length,
                          },
                          {
                            name: "Rejected / Blocked",
                            value: orgs.filter(
                              (o) => o.verification_status === "rejected" || o.is_blocked
                            ).length,
                          },
                        ]}
                        cx="50%"
                        cy="50%"
                        outerRadius={88}
                        dataKey="value"
                      >
                        <Cell fill="#16A34A" />
                        <Cell fill="#F59E0B" />
                        <Cell fill="#C62828" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Hospital Verification */}
      {activeTab === "hospitals" && (
      <Card id="hospital-verification" className="mb-6">
        <CardHeader>
          <CardTitle>Hospital Verification</CardTitle>
          <CardDescription>
            Review hospital registration requests and licence documents. Approve valid hospitals or reject invalid details (3 rejections block the account).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingOrgs ? (
            <p className="text-sm text-slate-500">Loading hospital registrations...</p>
          ) : hospitalOrgs.length === 0 ? (
            <p className="text-sm text-slate-500">No hospital registrations found.</p>
          ) : (
            <div className="space-y-3">
              {hospitalOrgs.map((org) => (
                <div
                  key={`hospital-${org.id}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#1E293B]">{org.name}</span>
                      <Badge
                        variant={
                          org.is_blocked
                            ? "danger"
                            : org.verification_status === "approved"
                              ? "success"
                              : org.verification_status === "rejected"
                                ? "danger"
                                : "warning"
                        }
                      >
                        {org.is_blocked ? "Blocked" : org.verification_status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Reg ID: {org.licensePrimary} • Licence No: {org.licenseSecondary} • Invalid attempts:{" "}
                      {org.invalid_attempts}/3
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {org.licence_document_path && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewDocument(org.licence_document_path!, org.name)}
                      >
                        <FileText className="mr-1.5 h-3.5 w-3.5" />
                        View Document
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={org.is_blocked || org.verification_status === "approved"}
                      onClick={() => handleOrgVerification(org, "approve")}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={org.is_blocked}
                      onClick={() => {
                        setRejectTarget(org);
                        setRejectReason("");
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Blood Bank Verification */}
      {activeTab === "blood-banks" && (
      <Card id="blood-bank-verification" className="mb-6">
        <CardHeader>
          <CardTitle>Blood Bank Verification</CardTitle>
          <CardDescription>
            Review blood bank registration requests. Approve valid blood banks or reject invalid details (3 rejections block the account).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingOrgs ? (
            <p className="text-sm text-slate-500">Loading blood bank registrations...</p>
          ) : bloodBankOrgs.length === 0 ? (
            <p className="text-sm text-slate-500">No blood bank registrations found.</p>
          ) : (
            <div className="space-y-3">
              {bloodBankOrgs.map((org) => (
                <div
                  key={`blood_bank-${org.id}`}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#1E293B]">{org.name}</span>
                      <Badge
                        variant={
                          org.is_blocked
                            ? "danger"
                            : org.verification_status === "approved"
                              ? "success"
                              : org.verification_status === "rejected"
                                ? "danger"
                                : "warning"
                        }
                      >
                        {org.is_blocked ? "Blocked" : org.verification_status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      FDA Licence: {org.licensePrimary} • Storage: {org.licenseSecondary} • Invalid attempts:{" "}
                      {org.invalid_attempts}/3
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={org.is_blocked || org.verification_status === "approved"}
                      onClick={() => handleOrgVerification(org, "approve")}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={org.is_blocked}
                      onClick={() => {
                        setRejectTarget(org);
                        setRejectReason("");
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Add Admin */}
      {activeTab === "add-admin" && (
      <Card id="add-admin" className="mb-6 max-w-xl">
        <CardHeader>
          <CardTitle>Add New Admin</CardTitle>
          <CardDescription>
            Create a new administrator account with access to the Admin Dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateAdmin} className="space-y-4">
            <Input
              label="Full Name"
              placeholder="e.g., Om Patil"
              value={adminForm.fullName}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, fullName: e.target.value }))}
              required
            />
            <Input
              label="Email Address"
              type="email"
              placeholder="admin@vitaldrop.ai"
              value={adminForm.email}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
            <Input
              label="Mobile No"
              type="tel"
              placeholder="e.g., 9876543210"
              value={adminForm.mobile}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, mobile: e.target.value }))}
            />
            <Input
              label="Address"
              placeholder="e.g., 12 MG Road"
              value={adminForm.address}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, address: e.target.value }))}
            />
            <Input
              label="City"
              placeholder="e.g., Malegaon"
              value={adminForm.city}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, city: e.target.value }))}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              value={adminForm.password}
              onChange={(e) => setAdminForm((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
            <Button type="submit" variant="primary" disabled={creatingAdmin}>
              {creatingAdmin ? "Creating Admin..." : "Create Admin"}
            </Button>
          </form>
        </CardContent>
      </Card>
      )}

      {/* Admin Settings */}
      {activeTab === "settings" && (
        <Card id="admin-settings" className="mb-6">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Registered Administrators</CardTitle>
              <CardDescription>
                View all registered admin accounts and manage their activation status.
              </CardDescription>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setAdminStatusFilter("Active")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  adminStatusFilter === "Active"
                    ? "bg-white text-[#16A34A] shadow-xs"
                    : "text-slate-600 hover:text-[#1E293B]"
                }`}
              >
                Active ({adminList.filter((a) => a.status === "Active").length})
              </button>
              <button
                type="button"
                onClick={() => setAdminStatusFilter("Deactive")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  adminStatusFilter === "Deactive"
                    ? "bg-white text-[#C62828] shadow-xs"
                    : "text-slate-600 hover:text-[#1E293B]"
                }`}
              >
                Deactive ({adminList.filter((a) => a.status === "Deactive").length})
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingOrgs ? (
              <p className="text-sm text-slate-500">Loading registered admins...</p>
            ) : adminList.length === 0 ? (
              <p className="text-sm text-slate-500">No registered admins found.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">City</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminList
                      .filter((admin) => admin.status === adminStatusFilter)
                      .map((admin) => (
                      <tr key={admin.id}>
                        <td className="px-4 py-3 font-medium text-[#1E293B]">
                          {admin.full_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{admin.email}</td>
                        <td className="px-4 py-3 text-slate-600">{admin.city ?? "—"}</td>
                        <td className="px-4 py-3">
                          <select
                            value={admin.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as "Active" | "Deactive";
                              setAdminList((prev) =>
                                prev.map((item) =>
                                  item.id === admin.id ? { ...item, status: nextStatus } : item
                                )
                              );
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E293B] focus:border-[#C62828] focus:outline-none"
                          >
                            <option value="Active">Active</option>
                            <option value="Deactive">Deactive</option>
                          </select>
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

      {/* Reject Reason Popup */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-[#1E293B]">
              Reject {rejectTarget.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Provide a reason for rejecting this registration. This message will be shown to the user.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Licence document is unclear or registration ID does not match."
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm text-[#1E293B] focus:border-[#C62828] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!rejectReason.trim()}
                onClick={async () => {
                  const target = rejectTarget;
                  const reason = rejectReason;
                  setRejectTarget(null);
                  await handleOrgVerification(target, "reject", reason);
                }}
              >
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Popup */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-[#1E293B]">
                  {previewDoc.name} — Licence Document
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open in New Tab
                </a>
                <Button size="sm" variant="outline" onClick={() => setPreviewDoc(null)}>
                  Close
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-50 p-4">
              {previewDoc.isImage ? (
                <img
                  src={previewDoc.url}
                  alt={`${previewDoc.name} licence document`}
                  className="mx-auto max-h-[72vh] rounded-lg object-contain"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={`${previewDoc.name} licence document`}
                  className="h-[72vh] w-full rounded-lg border border-slate-200 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
          Loading Admin Dashboard...
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
