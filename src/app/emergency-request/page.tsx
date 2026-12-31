"use client";

import { getSupabaseClient } from "@/lib/supabase";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Hospital,
  MapPin,
  Phone,
  User,
  Calendar,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { BLOOD_GROUPS, validatePhone } from "@/lib/utils";
import { BloodGroup, EmergencyPriority } from "@/types";

function EmergencyRequestContent() {
  const searchParams = useSearchParams();
  const defaultGroup = (searchParams.get("group") as BloodGroup) || "O-";
  const defaultCity = searchParams.get("city") || "";

  const [formData, setFormData] = useState({
    patientName: "",
    bloodGroup: BLOOD_GROUPS.includes(defaultGroup) ? defaultGroup : "O-",
    unitsRequired: "2",
    hospitalName: "",
    city: defaultCity,
    hospitalAddress: "",
    contactNumber: "",
    requiredDate: "2026-12-09",
    priority: "Critical" as EmergencyPriority,
    additionalInfo: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRequestId, setSubmittedRequestId] = useState<string | null>(null);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!formData.patientName.trim()) nextErrors.patientName = "Patient name is required.";
    if (!formData.bloodGroup) nextErrors.bloodGroup = "Select required blood group.";
    const units = Number(formData.unitsRequired);
    if (!units || units < 1 || units > 20) {
      nextErrors.unitsRequired = "Enter between 1 and 20 units.";
    }
    if (!formData.hospitalName.trim()) nextErrors.hospitalName = "Hospital name is required.";
    if (!formData.city.trim()) nextErrors.city = "City is required.";
    if (!formData.hospitalAddress.trim()) nextErrors.hospitalAddress = "Hospital address is required.";
    if (!validatePhone(formData.contactNumber)) {
      nextErrors.contactNumber = "Enter a valid contact number.";
    }
    if (!formData.requiredDate) nextErrors.requiredDate = "Required date is mandatory.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setErrors({ form: "Please sign in first to submit a blood request." });
        return;
      }

      const { data: hospital } = await supabase
        .from("hospitals")
        .select("id")
        .eq("user_id", session.user.id)
        .single();

      const priority =
        formData.priority === "Critical"
          ? "Critical"
          : formData.priority === "High"
            ? "High"
            : "Standard";

      const { data: inserted, error } = await supabase
        .from("blood_requests")
        .insert({
          user_id: session.user.id,
          hospital_id: hospital?.id ?? null,
          patient_name: formData.patientName.trim(),
          hospital_name: formData.hospitalName.trim(),
          city: formData.city.trim(),
          blood_group: formData.bloodGroup,
          units_required: Number(formData.unitsRequired) || 1,
          contact_phone: formData.contactNumber?.trim() || null,
          priority,
          status: "Pending",
        })
        .select("id")
        .single();

      if (error) throw error;
      setSubmittedRequestId(inserted.id.slice(0, 8).toUpperCase());
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to submit blood request.";
      setErrors({ form: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="danger" className="mb-2">
          <AlertCircle className="h-3.5 w-3.5" />
          Priority Emergency Dispatch
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">
          Emergency Blood Request
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Submit urgent blood requirements to notify nearby verified blood banks and compatible donors.
        </p>
      </div>

      {submittedRequestId ? (
        <Card className="p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#1E293B]">
              Emergency Request Created ({submittedRequestId})
            </h2>
            <p className="mt-2 max-w-lg text-sm text-slate-600">
              Sample request for <span className="font-semibold text-[#C62828]">{formData.unitsRequired} units of {formData.bloodGroup}</span>{" "}
              at <span className="font-semibold">{formData.hospitalName}, {formData.city}</span> has been
              validated in the frontend workflow.
            </p>
            <div className="mt-6 grid w-full max-w-lg grid-cols-2 gap-3 rounded-2xl bg-[#F8FAFC] p-4 text-left text-sm border border-slate-100">
              <div>
                <p className="text-xs text-slate-400">Patient</p>
                <p className="font-semibold text-[#1E293B]">{formData.patientName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Priority</p>
                <p className="font-semibold text-[#DC2626]">{formData.priority}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Required Date</p>
                <p className="font-semibold text-[#1E293B]">{formData.requiredDate}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Contact</p>
                <p className="font-semibold text-[#1E293B]">{formData.contactNumber}</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard">
                <Button variant="primary">Track in User Dashboard</Button>
              </Link>
              <Link
                href={`/find-blood?group=${encodeURIComponent(formData.bloodGroup)}&city=${encodeURIComponent(formData.city)}`}
              >
                <Button variant="outline">Search Blood Banks</Button>
              </Link>
              <Button variant="ghost" onClick={() => setSubmittedRequestId(null)}>
                Submit Another Request
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Patient & Hospital Requirement Form</CardTitle>
            <CardDescription>
              All fields marked with * are required for rapid blood bank matching.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            {Object.keys(errors).length > 0 && (
              <Alert
                variant="danger"
                title="Incomplete Emergency Form"
                description={Object.values(errors).join(" ")}
                className="mb-6"
              />
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Patient Name"
                  name="patientName"
                  placeholder="Full name of patient"
                  value={formData.patientName}
                  onChange={(e) => updateField("patientName", e.target.value)}
                  error={errors.patientName}
                  leftIcon={<User className="h-4 w-4" />}
                  required
                />
                <Select
                  label="Blood Group Required"
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={(e) => updateField("bloodGroup", e.target.value)}
                  error={errors.bloodGroup}
                  options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
                  required
                />
                <Input
                  label="Units Required"
                  type="number"
                  min={1}
                  max={20}
                  name="unitsRequired"
                  value={formData.unitsRequired}
                  onChange={(e) => updateField("unitsRequired", e.target.value)}
                  error={errors.unitsRequired}
                  required
                />
                <Select
                  label="Emergency Priority"
                  name="priority"
                  value={formData.priority}
                  onChange={(e) => updateField("priority", e.target.value)}
                  options={[
                    { label: "Critical (Immediate / ICU / Trauma)", value: "Critical" },
                    { label: "High (Within 6 Hours)", value: "High" },
                    { label: "Standard (Scheduled Surgery)", value: "Standard" },
                  ]}
                  required
                />
                <Input
                  label="Hospital Name"
                  name="hospitalName"
                  placeholder="e.g., KEM Memorial Hospital"
                  value={formData.hospitalName}
                  onChange={(e) => updateField("hospitalName", e.target.value)}
                  error={errors.hospitalName}
                  leftIcon={<Hospital className="h-4 w-4" />}
                  required
                />
                <Input
                  label="City"
                  name="city"
                  placeholder="e.g., Mumbai"
                  value={formData.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  error={errors.city}
                  leftIcon={<MapPin className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Hospital Address"
                  name="hospitalAddress"
                  placeholder="Ward / Building / Street address"
                  value={formData.hospitalAddress}
                  onChange={(e) => updateField("hospitalAddress", e.target.value)}
                  error={errors.hospitalAddress}
                  required
                />
                <Input
                  label="Contact Number"
                  type="tel"
                  name="contactNumber"
                  placeholder="+91 98201 44510"
                  value={formData.contactNumber}
                  onChange={(e) => updateField("contactNumber", e.target.value)}
                  error={errors.contactNumber}
                  leftIcon={<Phone className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Required Date"
                  type="date"
                  name="requiredDate"
                  value={formData.requiredDate}
                  onChange={(e) => updateField("requiredDate", e.target.value)}
                  error={errors.requiredDate}
                  leftIcon={<Calendar className="h-4 w-4" />}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="additionalInfo"
                  className="mb-1.5 block text-sm font-medium text-[#1E293B]"
                >
                  Additional Information
                </label>
                <textarea
                  id="additionalInfo"
                  rows={3}
                  placeholder="Component type (Whole Blood / PRBC / Platelets), OT room, or attendant instructions..."
                  value={formData.additionalInfo}
                  onChange={(e) => updateField("additionalInfo", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="danger"
                  size="lg"
                  className="w-full text-base font-semibold py-3.5"
                  isLoading={isSubmitting}
                >
                  <AlertCircle className="h-5 w-5" />
                  Submit Emergency Request
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function EmergencyRequestPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<LoadingSpinner label="Loading emergency request form..." />}>
          <EmergencyRequestContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
