"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Droplet,
  Heart,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { getSupabaseClient } from "@/lib/supabase";
import { validatePhone } from "@/lib/utils";

type TrackingStatus =
  | "Pending"
  | "Searching"
  | "Matched"
  | "Approved"
  | "Processing"
  | "Ready for Collection"
  | "Completed"
  | "Rejected"
  | "Cancelled";

interface TrackingResult {
  id: string;
  shortId: string;
  patientName: string;
  hospitalName: string;
  city: string;
  bloodGroup: string;
  unitsRequired: number;
  requestDate: string;
  priority: "Normal" | "Urgent" | "Emergency";
  status: TrackingStatus;
  bloodBank?: {
    name: string;
    address: string;
    contact: string;
    availability: string;
  };
  history: Array<{
    status: string;
    description: string;
    date: string;
    time: string;
  }>;
}

const TIMELINE_STAGES: Array<{ key: TrackingStatus; title: string; description: string }> = [
  {
    key: "Pending",
    title: "Request Submitted",
    description: "Blood request successfully registered.",
  },
  {
    key: "Searching",
    title: "Finding Blood Bank",
    description: "System is searching for a suitable blood bank.",
  },
  {
    key: "Matched",
    title: "Blood Bank Matched",
    description: "A suitable blood bank has been identified.",
  },
  {
    key: "Approved",
    title: "Request Approved",
    description: "Blood bank has accepted the request.",
  },
  {
    key: "Processing",
    title: "Blood Preparation",
    description: "Required blood units are being prepared.",
  },
  {
    key: "Ready for Collection",
    title: "Ready for Collection / Delivery",
    description: "Blood units are ready.",
  },
  {
    key: "Completed",
    title: "Request Completed",
    description: "Blood collection or delivery has been confirmed.",
  },
];

function getStatusBadgeClass(status: TrackingStatus): string {
  switch (status) {
    case "Pending":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Searching":
    case "Processing":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Matched":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "Approved":
    case "Ready for Collection":
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Rejected":
      return "bg-red-50 text-[#C62828] border-red-200";
    case "Cancelled":
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function TrackingPage() {
  const [requestId, setRequestId] = useState("");
  const [mobile, setMobile] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TrackingResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    const trimmedId = requestId.trim();
    const trimmedMobile = mobile.trim();

    if (!trimmedId || trimmedId.length < 4) {
      setErrorMsg("Please enter a valid Blood Request ID.");
      return;
    }
    if (!validatePhone(trimmedMobile)) {
      setErrorMsg("Please enter a valid 10–15 digit registered mobile number.");
      return;
    }

    setIsSearching(true);
    try {
      const supabase = getSupabaseClient();
      const { data: requests, error } = await supabase
        .from("blood_requests")
        .select(
          "id, user_id, patient_name, hospital_name, city, blood_group, units_required, contact_phone, priority, status, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      const normalizedInput = trimmedId.toLowerCase().replace(/^#/, "");
      const matched = (requests ?? []).find(
        (r) =>
          r.id.toLowerCase() === normalizedInput ||
          r.id.toLowerCase().startsWith(normalizedInput)
      );

      if (!matched) {
        setErrorMsg("No blood request found with that Request ID.");
        return;
      }

      const [{ data: profile }, { data: hospital }] = await Promise.all([
        supabase
          .from("profiles")
          .select("mobile")
          .eq("id", matched.user_id)
          .maybeSingle(),
        supabase
          .from("hospitals")
          .select("hospital_contact")
          .eq("user_id", matched.user_id)
          .maybeSingle(),
      ]);

      const inputDigits = trimmedMobile.replace(/\D/g, "").slice(-10);
      const requestDigits = (matched.contact_phone ?? "").replace(/\D/g, "").slice(-10);
      const profileDigits = (profile?.mobile ?? "").replace(/\D/g, "").slice(-10);
      const hospitalDigits = (hospital?.hospital_contact ?? "").replace(/\D/g, "").slice(-10);

      if (
        (requestDigits || profileDigits || hospitalDigits) &&
        inputDigits !== requestDigits &&
        inputDigits !== profileDigits &&
        inputDigits !== hospitalDigits
      ) {
        setErrorMsg("Mobile number verification failed for this Request ID.");
        return;
      }

      const created = new Date(matched.created_at);
      const mappedStatus: TrackingStatus =
        matched.status === "Dispatched"
          ? "Ready for Collection"
          : (matched.status as TrackingStatus);

      setResult({
        id: matched.id,
        shortId: matched.id.slice(0, 8).toUpperCase(),
        patientName: matched.patient_name,
        hospitalName: matched.hospital_name,
        city: matched.city ?? "N/A",
        bloodGroup: matched.blood_group,
        unitsRequired: matched.units_required,
        requestDate: created.toLocaleDateString(),
        priority:
          matched.priority === "Critical"
            ? "Emergency"
            : matched.priority === "High"
              ? "Urgent"
              : "Normal",
        status: mappedStatus,
        history: [
          {
            status: mappedStatus,
            description: `Current status: ${mappedStatus}`,
            date: created.toLocaleDateString(),
            time: created.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to track request right now. Please try again."
      );
    } finally {
      setIsSearching(false);
    }
  };

  const currentStageIndex = result
    ? TIMELINE_STAGES.findIndex((s) => s.key === result.status)
    : -1;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-rose-100 bg-gradient-to-b from-rose-50 via-pink-50/40 to-white py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-white px-4 py-1.5 text-xs font-semibold text-[#C62828] shadow-xs">
            <Activity className="h-3.5 w-3.5" />
            VitalDrop AI Tracking System
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-5xl">
            Track Your <span className="text-[#C62828]">Blood Request</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Stay informed about your blood request. Track every step from submission to
            successful fulfillment.
          </p>
          <div className="mt-6 flex items-center justify-center gap-4 text-rose-300">
            <Droplet className="h-5 w-5 fill-rose-200 text-[#C62828]" />
            <Activity className="h-6 w-12 text-[#C62828]" />
            <Heart className="h-5 w-5 fill-rose-200 text-[#C62828]" />
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        {/* Track Form */}
        <Card className="mx-auto max-w-2xl rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-100 text-center">
            <CardTitle>Verify &amp; Track Request</CardTitle>
            <CardDescription>
              Enter your Blood Request ID and registered mobile number to view live status.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {errorMsg && (
              <Alert
                variant="danger"
                title="Verification Failed"
                description={errorMsg}
                className="mb-5"
              />
            )}

            <form onSubmit={handleTrack} className="space-y-4">
              <Input
                label="Request ID"
                placeholder="Enter your Blood Request ID"
                value={requestId}
                onChange={(e) => setRequestId(e.target.value)}
                required
              />
              <Input
                label="Registered Mobile Number"
                type="tel"
                placeholder="Enter your registered mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={isSearching}
              >
                {isSearching ? (
                  <>
                    <LoadingSpinner />
                    <span className="ml-2">Searching Request...</span>
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Track My Request
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Tracking Result */}
        {result && (
          <div className="mt-10 space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Request Information */}
              <Card>
                <CardHeader className="border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <CardTitle>Request Information</CardTitle>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(
                        result.status
                      )}`}
                    >
                      {result.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="pt-5 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Request ID</span>
                    <span className="font-mono font-semibold text-[#1E293B]">
                      #{result.shortId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Patient Name</span>
                    <span className="font-semibold text-[#1E293B]">{result.patientName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Blood Group</span>
                    <Badge variant="danger">{result.bloodGroup}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Required Blood Units</span>
                    <span className="font-semibold text-[#1E293B]">
                      {result.unitsRequired} units
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Request Date</span>
                    <span className="font-medium text-[#1E293B]">{result.requestDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Request Priority</span>
                    <span className="font-semibold text-[#1E293B]">{result.priority}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Blood Bank Information */}
              <Card>
                <CardHeader className="border-b border-slate-100">
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-[#C62828]" />
                    Blood Bank Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  {result.bloodBank ? (
                    <div className="space-y-3 text-sm">
                      <p className="font-semibold text-[#1E293B]">{result.bloodBank.name}</p>
                      <p className="flex items-center gap-2 text-slate-600">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {result.bloodBank.address}
                      </p>
                      <p className="flex items-center gap-2 text-slate-600">
                        <Phone className="h-4 w-4 text-slate-400" />
                        {result.bloodBank.contact}
                      </p>
                      <Button variant="outline" size="sm" className="mt-2">
                        Contact Blood Bank
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                      <Clock className="mx-auto h-6 w-6 text-slate-400" />
                      <p className="mt-2 text-sm font-medium text-[#1E293B]">
                        No blood bank matched yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {result.hospitalName} ({result.city}) — awaiting blood bank confirmation.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Request Status Timeline */}
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Request Status Timeline</CardTitle>
                <CardDescription>
                  Step-by-step progress of your blood request.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {result.status === "Rejected" || result.status === "Cancelled" ? (
                  <Alert
                    variant="danger"
                    title={`Request ${result.status}`}
                    description={`This blood request has been marked as ${result.status.toLowerCase()}.`}
                  />
                ) : (
                  <div className="space-y-5">
                    {TIMELINE_STAGES.map((stage, idx) => {
                      const isCompleted = idx < currentStageIndex;
                      const isCurrent = idx === currentStageIndex;
                      return (
                        <div key={stage.key} className="flex items-start gap-4">
                          <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                              isCompleted
                                ? "border-emerald-200 bg-emerald-50 text-[#16A34A]"
                                : isCurrent
                                  ? "border-red-200 bg-red-50 text-[#C62828]"
                                  : "border-slate-200 bg-slate-50 text-slate-400"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : isCurrent ? (
                              <Activity className="h-4 w-4" />
                            ) : (
                              <Clock className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                isCurrent
                                  ? "text-[#C62828]"
                                  : isCompleted
                                    ? "text-[#1E293B]"
                                    : "text-slate-400"
                              }`}
                            >
                              {stage.title}
                            </p>
                            <p className="text-xs text-slate-500">{stage.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Request History */}
            <Card>
              <CardHeader className="border-b border-slate-100">
                <CardTitle>Request History</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-3">
                  {result.history.map((item, i) => (
                    <div
                      key={i}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1E293B]">{item.status}</p>
                        <p className="text-xs text-slate-500">{item.description}</p>
                      </div>
                      <p className="text-xs font-medium text-slate-500">
                        {item.date} • {item.time}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
