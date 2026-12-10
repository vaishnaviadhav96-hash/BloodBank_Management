"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Lock,
  MapPin,
  Building2,
  HeartHandshake,
  ShieldPlus,
  Droplet,
  CheckCircle2,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { BLOOD_GROUPS, cn, validateEmail, validatePhone } from "@/lib/utils";
import { SAMPLE_BLOOD_BANKS } from "@/data/mockData";
import { UserRole } from "@/types";

const roleOptions: Array<{
  id: UserRole;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "donor", label: "Donor", description: "Donate blood & track eligibility", icon: HeartHandshake },
  { id: "hospital", label: "Hospital", description: "Submit urgent ER requests", icon: ShieldPlus },
  { id: "blood_bank", label: "Blood Bank", description: "Manage blood stock inventory", icon: Building2 },
];

function RegisterFormContent() {
  const searchParams = useSearchParams();
  const initialRole = (searchParams.get("role") as UserRole) || "donor";

  const [role, setRole] = useState<UserRole>(
    ["donor", "patient", "hospital", "blood_bank"].includes(initialRole)
      ? initialRole
      : "donor"
  );
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    address: "",
    city: "",
    bloodGroup: "O+",
    // Role-specific fields
    lastDonationDate: "",
    donorWeightKg: "",
    preferredHospital: "",
    preferredBloodBank: "",
    hospitalName: "",
    hospitalLicenseId: "",
    bloodBankName: "",
    bloodBankLicenseNo: "",
    storageCapacity: "",
    attendingDoctor: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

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
    if (!formData.fullName.trim()) nextErrors.fullName = "Full name is required.";
    if (!validateEmail(formData.email)) nextErrors.email = "Enter a valid email address.";
    if (!validatePhone(formData.mobile)) nextErrors.mobile = "Enter a valid 10–15 digit mobile number.";
    if (formData.password.length < 6) nextErrors.password = "Password must be at least 6 characters.";
    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!formData.address.trim()) nextErrors.address = "Address is required.";
    if (!formData.city.trim()) nextErrors.city = "City is required.";
    if (!formData.bloodGroup) nextErrors.bloodGroup = "Please select a blood group.";

    if (role === "hospital") {
      if (!formData.hospitalName.trim()) nextErrors.hospitalName = "Hospital name is required.";
      if (!formData.hospitalLicenseId.trim()) nextErrors.hospitalLicenseId = "Registration ID is required.";
    }
    if (role === "blood_bank") {
      if (!formData.bloodBankName.trim()) nextErrors.bloodBankName = "Blood bank name is required.";
      if (!formData.bloodBankLicenseNo.trim()) nextErrors.bloodBankLicenseNo = "License number is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
          <Droplet className="h-6 w-6 fill-current" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">
          Create Your VitalDrop AI Account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Join the emergency blood availability network as a Donor, Hospital, or Blood Bank.
        </p>
      </div>

      {submitted ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-[#16A34A]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-[#1E293B]">
            Registration Form Validated
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Thank you, <span className="font-semibold text-[#1E293B]">{formData.fullName}</span>.
            Your <span className="font-semibold capitalize">{role.replace("_", " ")}</span>{" "}
            registration details are ready. (Backend persistence is disabled in this frontend UI demo.)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="primary">Go to User Dashboard</Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setSubmitted(false);
              }}
            >
              Edit Registration
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Select Your Role</CardTitle>
            <CardDescription>
              Additional verification fields adapt automatically based on your selected role.
            </CardDescription>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {roleOptions.map((opt) => {
                const Icon = opt.icon;
                const active = role === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRole(opt.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                      active
                        ? "border-[#C62828] bg-red-50/60 ring-2 ring-[#C62828]/15"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5",
                        active ? "text-[#C62828]" : "text-slate-400"
                      )}
                    />
                    <span className="mt-2 text-sm font-semibold text-[#1E293B]">
                      {opt.label}
                    </span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {Object.keys(errors).length > 0 && (
              <Alert
                variant="danger"
                title="Please check your inputs"
                description="Some required fields are missing or invalid."
                className="mb-6"
              />
            )}

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Core Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  error={errors.fullName}
                  leftIcon={<User className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  name="email"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  error={errors.email}
                  leftIcon={<Mail className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  name="mobile"
                  placeholder="+91 98765 43210"
                  value={formData.mobile}
                  onChange={(e) => updateField("mobile", e.target.value)}
                  error={errors.mobile}
                  leftIcon={<Phone className="h-4 w-4" />}
                  required
                />
                <Select
                  label="Blood Group"
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={(e) => updateField("bloodGroup", e.target.value)}
                  error={errors.bloodGroup}
                  options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
                  required
                />
                <Input
                  label="Password"
                  type="password"
                  name="password"
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  error={errors.password}
                  leftIcon={<Lock className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                  error={errors.confirmPassword}
                  leftIcon={<Lock className="h-4 w-4" />}
                  required
                />
                <Input
                  label="Address"
                  name="address"
                  placeholder="Street address, area"
                  value={formData.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  error={errors.address}
                  leftIcon={<MapPin className="h-4 w-4" />}
                  required
                />
                <Input
                  label="City"
                  name="city"
                  placeholder="e.g., Mumbai, Pune, Bengaluru"
                  value={formData.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  error={errors.city}
                  required
                />
              </div>

              {/* Role-Specific Additional Fields */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-5">
                <h3 className="text-sm font-semibold text-[#1E293B] mb-3">
                  {role === "donor" && "Donor Eligibility Information"}
                  {role === "patient" && "Patient Support Details"}
                  {role === "hospital" && "Hospital Verification Details"}
                  {role === "blood_bank" && "Blood Bank Licensing & Capacity"}
                </h3>

                {role === "donor" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Last Donation Date (Optional)"
                      type="date"
                      name="lastDonationDate"
                      value={formData.lastDonationDate}
                      onChange={(e) => updateField("lastDonationDate", e.target.value)}
                    />
                    <Input
                      label="Weight (kg)"
                      type="number"
                      name="donorWeightKg"
                      placeholder="e.g., 62"
                      value={formData.donorWeightKg}
                      onChange={(e) => updateField("donorWeightKg", e.target.value)}
                      hint="Minimum 50 kg recommended for blood donation."
                    />
                    <Select
                      label="Preferred Hospital"
                      name="preferredHospital"
                      placeholder="Select a hospital"
                      value={formData.preferredHospital}
                      onChange={(e) => updateField("preferredHospital", e.target.value)}
                      options={[
                        { label: "Civil Hospital, Nashik", value: "Civil Hospital, Nashik" },
                        { label: "Wockhardt Hospital, Nashik", value: "Wockhardt Hospital, Nashik" },
                        { label: "Apollo Hospital, Nashik", value: "Apollo Hospital, Nashik" },
                        { label: "Sahyadri Super Speciality Hospital, Nashik", value: "Sahyadri Super Speciality Hospital, Nashik" },
                        { label: "KIMS Manavta Hospital, Nashik", value: "KIMS Manavta Hospital, Nashik" },
                      ]}
                    />
                    <Select
                      label="Preferred Blood Bank"
                      name="preferredBloodBank"
                      placeholder="Select a blood bank"
                      value={formData.preferredBloodBank}
                      onChange={(e) => updateField("preferredBloodBank", e.target.value)}
                      options={SAMPLE_BLOOD_BANKS.map((bank) => ({
                        label: bank.name,
                        value: bank.name,
                      }))}
                    />
                  </div>
                )}

                {role === "patient" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Attending Physician / Hospital (Optional)"
                      name="attendingDoctor"
                      placeholder="Dr. Mehta / City Hospital"
                      value={formData.attendingDoctor}
                      onChange={(e) => updateField("attendingDoctor", e.target.value)}
                    />
                  </div>
                )}

                {role === "hospital" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Hospital Name"
                      name="hospitalName"
                      placeholder="e.g., Metro Trauma Center"
                      value={formData.hospitalName}
                      onChange={(e) => updateField("hospitalName", e.target.value)}
                      error={errors.hospitalName}
                      required
                    />
                    <Input
                      label="Hospital Registration / License ID"
                      name="hospitalLicenseId"
                      placeholder="e.g., HOSP-MH-4421"
                      value={formData.hospitalLicenseId}
                      onChange={(e) => updateField("hospitalLicenseId", e.target.value)}
                      error={errors.hospitalLicenseId}
                      required
                    />
                  </div>
                )}

                {role === "blood_bank" && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="Blood Bank Name"
                      name="bloodBankName"
                      placeholder="e.g., Lifeline Blood Bank"
                      value={formData.bloodBankName}
                      onChange={(e) => updateField("bloodBankName", e.target.value)}
                      error={errors.bloodBankName}
                      required
                    />
                    <Input
                      label="FDA / Regulatory License No."
                      name="bloodBankLicenseNo"
                      placeholder="e.g., BB-2026-991"
                      value={formData.bloodBankLicenseNo}
                      onChange={(e) => updateField("bloodBankLicenseNo", e.target.value)}
                      error={errors.bloodBankLicenseNo}
                      required
                    />
                    <Input
                      label="Cold Storage Capacity (Units)"
                      type="number"
                      name="storageCapacity"
                      placeholder="e.g., 500"
                      value={formData.storageCapacity}
                      onChange={(e) => updateField("storageCapacity", e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse items-center justify-between gap-4 pt-2 sm:flex-row">
                <p className="text-sm text-slate-500">
                  Already registered?{" "}
                  <Link href="/login" className="font-semibold text-[#C62828] hover:underline">
                    Sign in here
                  </Link>
                </p>
                <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
                  Complete Registration
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<LoadingSpinner label="Loading registration form..." />}>
          <RegisterFormContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
