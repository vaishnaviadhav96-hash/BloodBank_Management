"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Droplet,
  HeartHandshake,
  MapPin,
  Mail,
  Phone,
  Award,
  Clock,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { SAMPLE_DONATION_HISTORY, SAMPLE_DONOR_PROFILE } from "@/data/mockData";

export default function DonorDashboardPage() {
  const [donor] = useState(SAMPLE_DONOR_PROFILE);
  const [history] = useState(SAMPLE_DONATION_HISTORY);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState("2026-12-20");
  const [appointmentCenter, setAppointmentCenter] = useState(
    "Metro Central Blood Bank, Worli"
  );
  const [scheduledToast, setScheduledToast] = useState<string | null>(null);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setScheduleOpen(false);
    setScheduledToast(
      `Sample appointment request recorded for ${appointmentDate} at ${appointmentCenter}.`
    );
  };

  return (
    <DashboardShell
      title="Donor Dashboard"
      subtitle="View your blood group, eligibility status, and donation history"
      roleLabel="Voluntary Donor Portal"
      headerAction={
        <Button variant="primary" size="sm" onClick={() => setScheduleOpen(true)}>
          <Calendar className="h-4 w-4" />
          Schedule Donation
        </Button>
      }
    >
      {scheduledToast && (
        <Alert
          variant="success"
          title="Appointment Scheduled (Demo)"
          description={scheduledToast}
          className="mb-6"
          onDismiss={() => setScheduledToast(null)}
        />
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Blood Group</p>
              <p className="mt-1 text-3xl font-extrabold text-[#C62828]">
                {donor.bloodGroup}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <Droplet className="h-6 w-6 fill-current" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Donations</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {donor.totalDonations}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                ~{donor.livesImpacted} lives impacted
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <HeartHandshake className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Last Donation Date</p>
              <p className="mt-1 text-xl font-bold text-[#1E293B]">
                {donor.lastDonationDate}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">90-day cycle</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Eligibility Status</p>
              <div className="mt-2">
                <Badge variant={donor.isEligible ? "success" : "warning"}>
                  {donor.isEligible ? "Eligible to Donate" : "Cooldown Period"}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Eligible since {donor.nextEligibleDate}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Donor Profile + Upcoming Donation */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Donor Profile</CardTitle>
            <CardDescription>Verified sample donor record ({donor.id})</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C62828] text-white font-bold text-lg">
                {donor.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </div>
              <div>
                <p className="font-bold text-[#1E293B]">{donor.fullName}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <Badge variant="primary">{donor.bloodGroup}</Badge>
                  <Badge variant="success">Verified Donor</Badge>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>{donor.email}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{donor.phone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>{donor.city}</span>
              </p>
            </div>

            {/* Upcoming Donation Info */}
            {donor.upcomingAppointment && (
              <div className="rounded-xl border border-red-200 bg-red-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C62828]">
                  Upcoming Donation Information
                </p>
                <p className="mt-1.5 text-sm font-bold text-[#1E293B]">
                  {donor.upcomingAppointment.date} at {donor.upcomingAppointment.time}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {donor.upcomingAppointment.location}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Donation History */}
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Donation History</CardTitle>
            <CardDescription>
              Past completed voluntary blood donations (Sample Data)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Donation ID</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Blood Bank / Camp</th>
                    <th className="py-3 px-3">Units</th>
                    <th className="py-3 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-slate-700">
                        {item.id}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">{item.date}</td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-[#1E293B]">
                          {item.bloodBankName}
                        </p>
                        <p className="text-xs text-slate-500">{item.city}</p>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#1E293B]">
                        {item.units} Unit ({item.bloodGroup})
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <Badge variant="success">
                          <Award className="h-3 w-3" />
                          {item.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schedule Modal */}
      <Modal
        isOpen={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule Blood Donation"
        subtitle="Book a voluntary donation slot at a verified center"
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <Input
            label="Preferred Date"
            type="date"
            value={appointmentDate}
            onChange={(e) => setAppointmentDate(e.target.value)}
            required
          />
          <Input
            label="Blood Bank Location"
            value={appointmentCenter}
            onChange={(e) => setAppointmentCenter(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setScheduleOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm Slot
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
