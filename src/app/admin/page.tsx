"use client";

import React, { useState } from "react";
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

export default function AdminDashboardPage() {
  const [users, setUsers] = useState<PlatformUser[]>(SAMPLE_PLATFORM_USERS);
  const [userSearch, setUserSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"users" | "blood_banks" | "requests">("users");
  const [feedback, setFeedback] = useState<string | null>(null);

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

  return (
    <DashboardShell
      title="Admin Control Panel"
      subtitle="Platform-wide oversight for users, blood banks, requests, and analytics"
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

      {/* Top Platform KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Users</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {formatNumber(PLATFORM_STATS.totalDonors + 1420)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Sample platform total</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#1E293B]">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Registered Donors</p>
              <p className="mt-1 text-3xl font-bold text-[#C62828]">
                {formatNumber(PLATFORM_STATS.totalDonors)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Active donor pool</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <HeartHandshake className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Hospitals</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {formatNumber(PLATFORM_STATS.partnerHospitals)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Connected ER centers</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
              <Hospital className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Blood Banks</p>
              <p className="mt-1 text-3xl font-bold text-[#16A34A]">
                {formatNumber(PLATFORM_STATS.registeredBloodBanks)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Verified repositories</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <Building2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Request Summary Strip */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-slate-500" />
              <span className="text-sm font-medium text-slate-600">Total Blood Requests</span>
            </div>
            <span className="text-lg font-bold text-[#1E293B]">{totalRequests} (Sample)</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-[#F59E0B]" />
              <span className="text-sm font-medium text-slate-600">Pending Requests</span>
            </div>
            <span className="text-lg font-bold text-[#F59E0B]">{pendingRequests}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
              <span className="text-sm font-medium text-slate-600">Completed Requests</span>
            </div>
            <span className="text-lg font-bold text-[#16A34A]">{completedRequests}</span>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Chart + Recent Activities */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Network Supply vs. Demand Overview</CardTitle>
            <CardDescription>
              Monthly blood units requested vs. supplied (Sample Demonstration Data)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SAMPLE_MONTHLY_DEMAND.slice(0, 6)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="historical"
                    name="Requests (Units)"
                    fill="#C62828"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="supply"
                    name="Supply Fulfilled"
                    fill="#16A34A"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Recent Activities</CardTitle>
            <CardDescription>System audit stream (Sample)</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {[
              {
                title: "New Hospital Pending Verification",
                detail: "Sunrise Trauma Care (Bengaluru) submitted license docs.",
                time: "12 mins ago",
              },
              {
                title: "Critical O- Request Dispatched",
                detail: "Metro Central Blood Bank dispatched 2 units to KEM.",
                time: "45 mins ago",
              },
              {
                title: "AI Shortage Alert Triggered",
                detail: "Projected O- deficit in Mumbai for next 7 days.",
                time: "2 hours ago",
              },
              {
                title: "Voluntary Camp Batch Logged",
                detail: "+10 units of O+ added in Mumbai hub.",
                time: "4 hours ago",
              },
            ].map((act, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-[#C62828] shrink-0">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1E293B]">{act.title}</p>
                  <p className="text-xs text-slate-500">{act.detail}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{act.time}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Management Tabs: Users / Blood Banks / Requests */}
      <Card className="mt-6">
        <CardHeader className="border-b border-slate-100 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "users", label: "User Management" },
              { id: "blood_banks", label: "Blood Bank Management" },
              { id: "requests", label: "Request Management" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#C62828] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "users" && (
            <div className="w-full sm:w-64">
              <Input
                placeholder="Search users or city..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
          )}
        </CardHeader>

        <CardContent className="pt-4">
          {activeTab === "users" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Name</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">City</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold text-[#1E293B]">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-3 capitalize text-slate-700">
                        {u.role.replace("_", " ")}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600">{u.city}</td>
                      <td className="py-3.5 px-3">
                        <Badge
                          variant={
                            u.status === "Active"
                              ? "success"
                              : u.status === "Pending Verification"
                              ? "warning"
                              : "danger"
                          }
                        >
                          {u.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleUserStatus(u.id)}
                        >
                          {u.status === "Active" ? "Suspend" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "blood_banks" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Blood Bank</th>
                    <th className="py-3 px-3">City</th>
                    <th className="py-3 px-3">Contact</th>
                    <th className="py-3 px-3">Total Units</th>
                    <th className="py-3 pl-3 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SAMPLE_BLOOD_BANKS.map((bank) => {
                    const total = Object.values(bank.stock).reduce((a, b) => a + b, 0);
                    return (
                      <tr key={bank.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 font-semibold text-[#1E293B]">
                          {bank.name}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">{bank.city}</td>
                        <td className="py-3.5 px-3 text-slate-600">{bank.phone}</td>
                        <td className="py-3.5 px-3 font-semibold text-[#1E293B]">
                          {total} units
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <Badge variant="success">Verified</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "requests" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">ID</th>
                    <th className="py-3 px-3">Patient & Hospital</th>
                    <th className="py-3 px-3">Blood Group</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SAMPLE_BLOOD_REQUESTS.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3 font-mono text-xs font-semibold">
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
    </DashboardShell>
  );
}
