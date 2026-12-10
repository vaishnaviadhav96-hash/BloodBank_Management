"use client";

import React, { useState } from "react";
import Link from "next/link";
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
import { SAMPLE_BLOOD_REQUESTS } from "@/data/mockData";
import {
  getPriorityBadgeVariant,
  getRequestStatusBadgeVariant,
} from "@/lib/utils";
import { RequestStatus } from "@/types";

export default function UserDashboardPage() {
  const [statusFilter, setStatusFilter] = useState<"All" | RequestStatus>("All");

  const totalRequests = SAMPLE_BLOOD_REQUESTS.length;
  const pendingRequests = SAMPLE_BLOOD_REQUESTS.filter(
    (r) => r.status === "Pending" || r.status === "Matched"
  ).length;
  const completedRequests = SAMPLE_BLOOD_REQUESTS.filter(
    (r) => r.status === "Completed"
  ).length;

  const filteredRequests = SAMPLE_BLOOD_REQUESTS.filter(
    (r) => statusFilter === "All" || r.status === statusFilter
  );

  return (
    <DashboardShell
      title="Hospital Dashboard"
      subtitle="Manage hospital blood requests, ER requirements, and emergency activity"
      roleLabel="Hospital Portal"
      headerAction={
        <Link href="/emergency-request">
          <Button variant="primary" size="sm">
            <AlertCircle className="h-4 w-4" />
            Create Emergency Request
          </Button>
        </Link>
      }
    >
      {/* Welcome Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
            Welcome Back
          </span>
          <h2 className="mt-1 text-2xl font-bold text-[#1E293B]">
            Civil Hospital, Nashik
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track your emergency blood requests and find verified blood banks nearby.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/find-blood">
            <Button variant="outline" size="md">
              Find Blood Nearby
            </Button>
          </Link>
          <Link href="/emergency-request">
            <Button variant="danger" size="md">
              <AlertCircle className="h-4 w-4" />
              Create Emergency Request
            </Button>
          </Link>
        </div>
      </div>

      <Alert
        variant="info"
        description="Sample demonstration data is displayed below for frontend UI evaluation."
        className="mb-6"
      />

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
            <CardDescription>Registered account summary (Sample)</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#C62828] font-bold">
                <User className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-[#1E293B]">Civil Hospital, Nashik</p>
                <Badge variant="success">Verified Hospital</Badge>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center gap-2.5 text-slate-600">
                <Droplet className="h-4 w-4 text-[#C62828]" />
                <span>License ID: <strong className="text-[#1E293B]">HOSP-MH-4421</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>blooddesk@civilhospital-nashik.demo</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>+91 253 257 1122</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>Trimbak Road, Nashik</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Recent Activity & Requests</CardTitle>
              <CardDescription>Sample request tracking log</CardDescription>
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
                title="No requests match this status"
                description="Try selecting All to view all sample blood requests."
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
    </DashboardShell>
  );
}
