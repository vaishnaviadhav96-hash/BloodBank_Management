"use client";

import React, { Suspense, useEffect, useState } from "react";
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
  Upload,
  FileText,
  X,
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
import { getSupabaseClient } from "@/lib/supabase";
import { UserRole, BloodGroup } from "@/types";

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
    hospitalLicenceNumber: "",
    bloodBankName: "",
    bloodBankLicenseNo: "",
    storageCapacity: "",
    attendingDoctor: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [licenceFile, setLicenceFile] = useState<File | null>(null);
  const [licencePreviewUrl, setLicencePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [registeredHospitals, setRegisteredHospitals] = useState<
    Array<{ id: string; hospital_name: string; registration_license_id: string }>
  >([]);
  const [registeredBloodBanks, setRegisteredBloodBanks] = useState<
    Array<{ id: string; blood_bank_name: string }>
  >([]);

  useEffect(() => {
    const loadRegisteredEntities = async () => {
      try {
        const supabase = getSupabaseClient();
        const [
          { data: hospitalsData, error: hospitalsError },
          { data: bloodBanksData, error: bloodBanksError },
        ] = await Promise.all([
          supabase
            .from("hospitals")
            .select("id, hospital_name, registration_license_id")
            .eq("verification_status", "approved")
            .neq("is_blocked", true)
            .order("hospital_name", { ascending: true })
            .order("registration_license_id", { ascending: true }),
          supabase
            .from("blood_banks")
            .select("id, blood_bank_name")
            .eq("verification_status", "approved")
            .neq("is_blocked", true)
            .order("blood_bank_name", { ascending: true }),
        ]);

        if (hospitalsError) {
          console.error("Failed to load hospitals:", hospitalsError.message);
        } else if (hospitalsData) {
          setRegisteredHospitals(hospitalsData);
        }

        if (bloodBanksError) {
          console.error("Failed to load blood banks:", bloodBanksError.message);
        } else if (bloodBanksData) {
          setRegisteredBloodBanks(bloodBanksData);
        }
      } catch (err) {
        console.error("Failed to load registered entities:", err);
      }
    };
    loadRegisteredEntities();
  }, []);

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
    if (!formData.bloodGroup) {
      nextErrors.bloodGroup = "Please select a blood group.";
    } else if (!BLOOD_GROUPS.includes(formData.bloodGroup as BloodGroup)) {
      nextErrors.bloodGroup = "Please select a valid blood group.";
    }

    if (role === "hospital") {
      if (!formData.hospitalName.trim()) nextErrors.hospitalName = "Hospital name is required.";
      if (!formData.hospitalLicenseId.trim()) nextErrors.hospitalLicenseId = "Registration ID is required.";
      if (!formData.hospitalLicenceNumber.trim()) {
        nextErrors.hospitalLicenceNumber = "Hospital licence number is required.";
      }
      if (!licenceFile) {
        nextErrors.licenceFile = "Please upload a valid Hospital Operating Licence document.";
      }
    }
    if (role === "blood_bank") {
      if (!formData.bloodBankName.trim()) nextErrors.bloodBankName = "Blood bank name is required.";
      if (!formData.bloodBankLicenseNo.trim()) nextErrors.bloodBankLicenseNo = "License number is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
            role,
          },
        },
      });

      if (authError) {
        if (authError.message.toLowerCase().includes("already registered")) {
          throw new Error("Already registered. Registration failed.");
        }
        throw authError;
      }
      if (!authData.user) {
        throw new Error("Registration failed: no user returned from Supabase Auth.");
      }

      const userId = authData.user.id;

      const { error: profileError } = await supabase.from("profiles").insert({
        id: userId,
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        role,
        address: formData.address.trim(),
        city: formData.city.trim(),
      });

      if (profileError) throw profileError;

      if (role === "hospital") {
        let licenceDocumentPath: string | null = null;

        if (licenceFile) {
          const safeName = licenceFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const filePath = `${userId}/${Date.now()}-${safeName}`;
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from("hospital-licences")
            .upload(filePath, licenceFile);

          if (uploadError) throw uploadError;
          licenceDocumentPath = uploadData.path;
        }

        const { error: hospitalError } = await supabase.from("hospitals").insert({
          user_id: userId,
          hospital_name: formData.hospitalName.trim(),
          registration_license_id: formData.hospitalLicenseId.trim(),
          licence_number: formData.hospitalLicenceNumber.trim(),
          licence_document_path: licenceDocumentPath,
          blood_group: formData.bloodGroup,
          blood_groups_available: [formData.bloodGroup],
          verification_status: "pending",
        });

        if (hospitalError) throw hospitalError;
      } else if (role === "blood_bank") {
        const { error: bloodBankError } = await supabase.from("blood_banks").insert({
          user_id: userId,
          blood_bank_name: formData.bloodBankName.trim(),
          fda_license_number: formData.bloodBankLicenseNo.trim(),
          cold_storage_capacity: formData.storageCapacity.trim() || null,
          verification_status: "pending",
        });

        if (bloodBankError) throw bloodBankError;
      } else if (role === "donor") {
        const parsedWeight = formData.donorWeightKg.trim()
          ? Number(formData.donorWeightKg)
          : null;

        const { error: donorError } = await supabase.from("donor_profiles").insert({
          user_id: userId,
          blood_group: formData.bloodGroup,
          weight: parsedWeight !== null && !Number.isNaN(parsedWeight) ? parsedWeight : null,
          last_donation_date: formData.lastDonationDate || null,
          preferred_hospital_id: formData.preferredHospital || null,
          preferred_blood_bank_id: formData.preferredBloodBank || null,
          available: true,
          eligibility_status: "eligible",
        });

        if (donorError) throw donorError;
      }

      setSubmitted(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "An unexpected error occurred during registration.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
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
            {role === "hospital" ? (
              "Registration submitted successfully. Your document is waiting for admin verification."
            ) : (
              <>
                Thank you, <span className="font-semibold text-[#1E293B]">{formData.fullName}</span>.
                Your <span className="font-semibold capitalize">{role.replace("_", " ")}</span>{" "}
                registration has been saved.
              </>
            )}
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
            {submitError && (
              <Alert
                variant="danger"
                title="Registration failed"
                description={submitError}
                className="mb-6"
              />
            )}
            {Object.keys(errors).length > 0 && (
              <Alert
                variant="danger"
                title="Please check your inputs"
                description={Object.values(errors).join(" ")}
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
                      placeholder={
                        registeredHospitals.length > 0
                          ? "Select a registered hospital"
                          : "No registered hospitals yet"
                      }
                      value={formData.preferredHospital}
                      onChange={(e) => updateField("preferredHospital", e.target.value)}
                      options={registeredHospitals.map((hospital) => ({
                        label: `${hospital.hospital_name} (${hospital.registration_license_id})`,
                        value: hospital.id,
                      }))}
                    />
                    <Select
                      label="Preferred Blood Bank"
                      name="preferredBloodBank"
                      placeholder={
                        registeredBloodBanks.length > 0
                          ? "Select a registered blood bank"
                          : "No registered blood banks yet"
                      }
                      value={formData.preferredBloodBank}
                      onChange={(e) => updateField("preferredBloodBank", e.target.value)}
                      options={registeredBloodBanks.map((bank) => ({
                        label: bank.blood_bank_name,
                        value: bank.id,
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
                  <div className="space-y-5">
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

                    {/* Hospital Licence Verification */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-[#1E293B]">
                          Hospital Licence Verification
                        </h4>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Upload your valid Hospital Operating Licence issued by the competent authority.
                        </p>
                      </div>

                      <Input
                        label="Hospital Licence Number"
                        name="hospitalLicenceNumber"
                        placeholder="e.g., LIC-MH-2026-8841"
                        value={formData.hospitalLicenceNumber}
                        onChange={(e) => updateField("hospitalLicenceNumber", e.target.value)}
                        error={errors.hospitalLicenceNumber}
                        required
                      />

                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">
                          Upload Hospital Operating Licence <span className="text-[#C62828]">*</span>
                        </label>

                        {!licenceFile ? (
                          <label
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDragging(false);
                              const file = e.dataTransfer.files?.[0];
                              if (!file) return;
                              const allowed = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
                              if (!allowed.includes(file.type)) {
                                setErrors((prev) => ({
                                  ...prev,
                                  licenceFile: "Unsupported format. Please upload JPG, JPEG, PNG, or PDF.",
                                }));
                                return;
                              }
                              if (file.size > 5 * 1024 * 1024) {
                                setErrors((prev) => ({
                                  ...prev,
                                  licenceFile: "File size exceeds 5 MB limit.",
                                }));
                                return;
                              }
                              setErrors((prev) => {
                                const copy = { ...prev };
                                delete copy.licenceFile;
                                return copy;
                              });
                              setLicenceFile(file);
                              if (file.type.startsWith("image/")) {
                                setLicencePreviewUrl(URL.createObjectURL(file));
                              } else {
                                setLicencePreviewUrl(null);
                              }
                            }}
                            className={cn(
                              "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
                              isDragging
                                ? "border-[#C62828] bg-red-50/50"
                                : "border-slate-300 bg-[#F8FAFC] hover:border-[#C62828]/60 hover:bg-red-50/20",
                              errors.licenceFile ? "border-[#DC2626]" : ""
                            )}
                          >
                            <Upload className="h-7 w-7 text-[#C62828]" />
                            <p className="mt-2 text-sm font-medium text-[#1E293B]">
                              Drag &amp; drop your licence document here, or{" "}
                              <span className="text-[#C62828] underline">browse</span>
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Supported formats: JPG, JPEG, PNG, PDF (Max 5 MB)
                            </p>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const allowed = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
                                if (!allowed.includes(file.type)) {
                                  setErrors((prev) => ({
                                    ...prev,
                                    licenceFile: "Unsupported format. Please upload JPG, JPEG, PNG, or PDF.",
                                  }));
                                  return;
                                }
                                if (file.size > 5 * 1024 * 1024) {
                                  setErrors((prev) => ({
                                    ...prev,
                                    licenceFile: "File size exceeds 5 MB limit.",
                                  }));
                                  return;
                                }
                                setErrors((prev) => {
                                  const copy = { ...prev };
                                  delete copy.licenceFile;
                                  return copy;
                                });
                                setLicenceFile(file);
                                if (file.type.startsWith("image/")) {
                                  setLicencePreviewUrl(URL.createObjectURL(file));
                                } else {
                                  setLicencePreviewUrl(null);
                                }
                              }}
                            />
                          </label>
                        ) : (
                          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#C62828]">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#1E293B]">
                                    {licenceFile.name}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {(licenceFile.size / (1024 * 1024)).toFixed(2)} MB
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B] hover:bg-slate-50">
                                  Replace
                                  <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      if (file.size > 5 * 1024 * 1024) {
                                        setErrors((prev) => ({
                                          ...prev,
                                          licenceFile: "File size exceeds 5 MB limit.",
                                        }));
                                        return;
                                      }
                                      setLicenceFile(file);
                                      if (file.type.startsWith("image/")) {
                                        setLicencePreviewUrl(URL.createObjectURL(file));
                                      } else {
                                        setLicencePreviewUrl(null);
                                      }
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLicenceFile(null);
                                    setLicencePreviewUrl(null);
                                  }}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                                  aria-label="Remove document"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                            {licencePreviewUrl && (
                              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                                <img
                                  src={licencePreviewUrl}
                                  alt="Hospital licence preview"
                                  className="max-h-44 w-full object-contain rounded"
                                />
                              </div>
                            )}
                          </div>
                        )}
                        {errors.licenceFile && (
                          <p className="mt-1.5 text-xs font-medium text-[#DC2626]">
                            {errors.licenceFile}
                          </p>
                        )}
                      </div>
                    </div>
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
