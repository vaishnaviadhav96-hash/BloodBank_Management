"use client";

import React, { useState } from "react";
import { Building2, FileText, ShieldCheck, User, Pencil, Save, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";

export interface BloodBankProfileData {
  bloodBankId: string | null;
  userId: string;
  bloodBankName: string;
  registrationId: string;
  fdaLicenseNumber: string;
  email: string;
  mobile: string;
  address: string;
  city: string;
  coldStorageCapacity: string;
  authorizedName: string;
  authorizedEmail: string;
  authorizedMobile: string;
  verificationStatus: string;
  verificationRemark: string | null;
  licenceDocumentPath: string | null;
}

export function BloodBankProfileSection({
  profile,
  onUpdated,
}: {
  profile: BloodBankProfileData;
  onUpdated: (updated: BloodBankProfileData) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );
  const [form, setForm] = useState<BloodBankProfileData>(profile);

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

      if (profile.bloodBankId) {
        const { error: bankError } = await supabase
          .from("blood_banks")
          .update({
            blood_bank_name: form.bloodBankName.trim(),
            blood_bank_email: form.email.trim() || null,
            blood_bank_contact: form.mobile.trim() || null,
            cold_storage_capacity: form.coldStorageCapacity.trim() || null,
          })
          .eq("id", profile.bloodBankId);

        if (bankError) throw bankError;
      }

      onUpdated(form);
      setIsEditing(false);
      setFeedback({ type: "success", text: "Blood bank profile updated successfully." });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to update blood bank profile.",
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
          <h2 className="text-lg font-bold text-[#1E293B]">Blood Bank Profile</h2>
          <p className="text-xs text-slate-500">
            View and update your registered blood bank and authorized contact details.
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

      {/* A. Blood Bank Information */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#C62828]" />
            <div>
              <CardTitle>Blood Bank Information</CardTitle>
              <CardDescription>
                Registration ID and FDA License Number are locked after verification.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Blood Bank Name"
            value={form.bloodBankName}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, bloodBankName: e.target.value }))}
          />
          <Input label="Blood Bank Registration ID" value={form.registrationId} disabled />
          <Input label="FDA / Regulatory License Number" value={form.fdaLicenseNumber} disabled />
          <Input
            label="Email Address"
            type="email"
            value={form.email}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          />
          <Input
            label="Mobile Number"
            type="tel"
            value={form.mobile}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
          />
          <Input
            label="Cold Storage Capacity (Units)"
            value={form.coldStorageCapacity}
            disabled={!isEditing}
            placeholder="e.g., 500 units"
            onChange={(e) => setForm((p) => ({ ...p, coldStorageCapacity: e.target.value }))}
          />
          <Input
            label="City"
            value={form.city}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
          />
          <Input
            label="Full Address"
            value={form.address}
            disabled={!isEditing}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
          />
        </CardContent>
      </Card>

      {/* B. Authorized Person Information */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#C62828]" />
            <div>
              <CardTitle>Authorized Person Information</CardTitle>
              <CardDescription>Primary contact person for this blood bank.</CardDescription>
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

      {/* C. License & Verification Details */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#16A34A]" />
            <div>
              <CardTitle>License &amp; Verification Details</CardTitle>
              <CardDescription>
                Verification status is managed by platform administrators.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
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
            {profile.verificationRemark && (
              <p className="text-xs text-slate-500">
                Remarks: <span className="font-medium text-[#1E293B]">{profile.verificationRemark}</span>
              </p>
            )}
          </div>
          <div>
            {profile.licenceDocumentPath ? (
              <Button variant="outline" size="sm" onClick={handleViewDocument}>
                <FileText className="mr-1.5 h-3.5 w-3.5" />
                View / Download Document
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
