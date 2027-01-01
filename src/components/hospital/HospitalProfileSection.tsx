"use client";

import React, { useState } from "react";
import { Building2, FileText, ShieldCheck, User, Pencil, Save, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { BLOOD_GROUPS } from "@/lib/utils";
import { getSupabaseClient } from "@/lib/supabase";

export interface HospitalProfileData {
  hospitalId: string | null;
  userId: string;
  hospitalName: string;
  registrationId: string;
  licenseNumber: string;
  hospitalEmail: string;
  hospitalContact: string;
  address: string;
  city: string;
  bloodGroup: string;
  bloodGroupsAvailable: string[];
  authorizedName: string;
  authorizedEmail: string;
  authorizedMobile: string;
  verificationStatus: string;
  licenceDocumentPath: string | null;
}

export function HospitalProfileSection({
  profile,
  onUpdated,
}: {
  profile: HospitalProfileData;
  onUpdated: (updated: HospitalProfileData) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );
  const [form, setForm] = useState<HospitalProfileData>(profile);

  const handleToggleBloodGroup = (group: string) => {
    setForm((prev) => {
      const exists = prev.bloodGroupsAvailable.includes(group);
      return {
        ...prev,
        bloodGroupsAvailable: exists
          ? prev.bloodGroupsAvailable.filter((g) => g !== group)
          : [...prev.bloodGroupsAvailable, group],
      };
    });
  };

  const handleViewDocument = async () => {
    if (!profile.licenceDocumentPath) return;
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.storage
        .from("hospital-licences")
        .createSignedUrl(profile.licenceDocumentPath, 300);
      if (error) throw error;
      if (data?.signedUrl) {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to open licence document.",
      });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const supabase = getSupabaseClient();

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: form.authorizedName.trim(),
          mobile: form.authorizedMobile.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
        })
        .eq("id", profile.userId);

      if (profileError) throw profileError;

      if (profile.hospitalId) {
        const { error: hospitalError } = await supabase
          .from("hospitals")
          .update({
            hospital_name: form.hospitalName.trim(),
            hospital_email: form.hospitalEmail.trim() || null,
            hospital_contact: form.hospitalContact.trim() || null,
            blood_group: form.bloodGroup || null,
            blood_groups_available: form.bloodGroupsAvailable,
          })
          .eq("id", profile.hospitalId);

        if (hospitalError) throw hospitalError;
      }

      onUpdated(form);
      setIsEditing(false);
      setFeedback({ type: "success", text: "Hospital profile updated successfully." });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to update hospital profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(profile);
    setIsEditing(false);
    setFeedback(null);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <Alert
          variant={feedback.type}
          description={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">Hospital Profile</h2>
          <p className="text-xs text-slate-500">
            View and manage your registered hospital and authorized contact details.
          </p>
        </div>
        {!isEditing ? (
          <Button variant="primary" size="sm" onClick={() => setIsEditing(true)}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCancel} disabled={saving}>
              <X className="mr-1.5 h-3.5 w-3.5" />
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>

      {/* Hospital Information */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#2563EB]" />
            <div>
              <CardTitle>Hospital Information</CardTitle>
              <CardDescription>
                Registration ID and License Number are locked after registration.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Hospital Name"
            value={form.hospitalName}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, hospitalName: e.target.value }))}
          />
          <Input label="Hospital Registration ID" value={form.registrationId} disabled />
          <Input label="Hospital License Number" value={form.licenseNumber} disabled />
          <Input
            label="Hospital Email Address"
            type="email"
            value={form.hospitalEmail}
            disabled={!isEditing}
            placeholder="hospital@domain.com"
            onChange={(e) => setForm((p) => ({ ...p, hospitalEmail: e.target.value }))}
          />
          <Input
            label="Hospital Contact Number"
            type="tel"
            value={form.hospitalContact}
            disabled={!isEditing}
            placeholder="+91 98765 43210"
            onChange={(e) => setForm((p) => ({ ...p, hospitalContact: e.target.value }))}
          />
          <Input
            label="City"
            value={form.city}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
          />
          <div className="sm:col-span-2">
            <Input
              label="Full Address"
              value={form.address}
              disabled={!isEditing}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            />
          </div>
          <Select
            label="Primary Blood Group"
            value={form.bloodGroup}
            disabled={!isEditing}
            placeholder="Select blood group"
            options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
            onChange={(e) => setForm((p) => ({ ...p, bloodGroup: e.target.value }))}
          />
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Blood Groups Available
            </label>
            <div className="flex flex-wrap gap-2">
              {BLOOD_GROUPS.map((bg) => {
                const selected = form.bloodGroupsAvailable.includes(bg);
                return (
                  <button
                    key={bg}
                    type="button"
                    disabled={!isEditing}
                    onClick={() => handleToggleBloodGroup(bg)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                        : "border-slate-200 bg-white text-slate-500"
                    } ${isEditing ? "cursor-pointer hover:border-blue-300" : "cursor-default"}`}
                  >
                    {bg}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Authorized Person Information */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#2563EB]" />
            <div>
              <CardTitle>Authorized Person Information</CardTitle>
              <CardDescription>Primary contact person for this hospital account.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Full Name"
            value={form.authorizedName}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, authorizedName: e.target.value }))}
          />
          <Input label="Email Address" value={form.authorizedEmail} disabled />
          <Input
            label="Mobile Number"
            type="tel"
            value={form.authorizedMobile}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, authorizedMobile: e.target.value }))}
          />
        </CardContent>
      </Card>

      {/* Hospital Verification */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
            <div>
              <CardTitle>Hospital Verification</CardTitle>
              <CardDescription>
                Verification status is managed by platform administrators.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Verification Status
            </p>
            <Badge
              variant={
                profile.verificationStatus === "approved"
                  ? "success"
                  : profile.verificationStatus === "rejected"
                    ? "danger"
                    : "warning"
              }
            >
              {profile.verificationStatus.toUpperCase()}
            </Badge>
          </div>
          <div>
            {profile.licenceDocumentPath ? (
              <Button variant="outline" size="sm" onClick={handleViewDocument}>
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                View Document
              </Button>
            ) : (
              <span className="text-xs text-slate-400">No licence document uploaded</span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
