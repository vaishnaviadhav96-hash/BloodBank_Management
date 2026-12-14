"use client";

import React, { useEffect, useState } from "react";
import { Bell, Droplet, HeartHandshake, Building2, AlertTriangle, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";

interface NotificationPrefsState {
  blood_request_notifications: {
    new_request: boolean;
    approved: boolean;
    rejected: boolean;
    fulfilled: boolean;
  };
  donor_notifications: {
    new_donor: boolean;
    response_received: boolean;
    eligibility_update: boolean;
  };
  blood_bank_notifications: {
    inventory_updates: boolean;
    availability_alerts: boolean;
    response_received: boolean;
  };
  emergency_notifications: {
    emergency_alerts: boolean;
    critical_shortage: boolean;
    urgent_availability: boolean;
  };
}

const DEFAULT_PREFS: NotificationPrefsState = {
  blood_request_notifications: {
    new_request: true,
    approved: true,
    rejected: true,
    fulfilled: true,
  },
  donor_notifications: {
    new_donor: true,
    response_received: true,
    eligibility_update: true,
  },
  blood_bank_notifications: {
    inventory_updates: true,
    availability_alerts: true,
    response_received: true,
  },
  emergency_notifications: {
    emergency_alerts: true,
    critical_shortage: true,
    urgent_availability: true,
  },
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-sm text-[#1E293B]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? "bg-[#2563EB]" : "bg-slate-200"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function NotificationSettingsSection({ hospitalId }: { hospitalId: string | null }) {
  const [prefs, setPrefs] = useState<NotificationPrefsState>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );

  useEffect(() => {
    const loadPrefs = async () => {
      if (!hospitalId) {
        setLoading(false);
        return;
      }
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from("notification_preferences")
          .select(
            "blood_request_notifications, donor_notifications, blood_bank_notifications, emergency_notifications"
          )
          .eq("hospital_id", hospitalId)
          .maybeSingle();

        if (error) throw error;
        if (data) {
          setPrefs({
            blood_request_notifications: {
              ...DEFAULT_PREFS.blood_request_notifications,
              ...(data.blood_request_notifications ?? {}),
            },
            donor_notifications: {
              ...DEFAULT_PREFS.donor_notifications,
              ...(data.donor_notifications ?? {}),
            },
            blood_bank_notifications: {
              ...DEFAULT_PREFS.blood_bank_notifications,
              ...(data.blood_bank_notifications ?? {}),
            },
            emergency_notifications: {
              ...DEFAULT_PREFS.emergency_notifications,
              ...(data.emergency_notifications ?? {}),
            },
          });
        }
      } catch (err) {
        setFeedback({
          type: "danger",
          text: err instanceof Error ? err.message : "Failed to load notification preferences.",
        });
      } finally {
        setLoading(false);
      }
    };
    loadPrefs();
  }, [hospitalId]);

  const setAll = (enabled: boolean) => {
    setPrefs({
      blood_request_notifications: {
        new_request: enabled,
        approved: enabled,
        rejected: enabled,
        fulfilled: enabled,
      },
      donor_notifications: {
        new_donor: enabled,
        response_received: enabled,
        eligibility_update: enabled,
      },
      blood_bank_notifications: {
        inventory_updates: enabled,
        availability_alerts: enabled,
        response_received: enabled,
      },
      emergency_notifications: {
        emergency_alerts: enabled,
        critical_shortage: enabled,
        urgent_availability: enabled,
      },
    });
  };

  const handleSave = async () => {
    if (!hospitalId) {
      setFeedback({ type: "danger", text: "Hospital record not found for this account." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from("notification_preferences").upsert(
        {
          hospital_id: hospitalId,
          ...prefs,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "hospital_id" }
      );
      if (error) throw error;
      setFeedback({ type: "success", text: "Notification preferences saved successfully." });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to save notification preferences.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading notification preferences...</p>;
  }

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
          <h2 className="text-lg font-bold text-[#1E293B]">Notification Settings</h2>
          <p className="text-xs text-slate-500">
            Control which alerts and updates your hospital receives.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setAll(true)}>
            <Bell className="mr-1.5 h-3.5 w-3.5" />
            Enable All Notifications
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAll(false)}>
            Disable All Notifications
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Droplet className="h-5 w-5 text-[#2563EB]" />
              <div>
                <CardTitle>Blood Request Notifications</CardTitle>
                <CardDescription>Updates on your hospital&apos;s blood requests.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100">
            <ToggleSwitch
              label="New blood request received"
              checked={prefs.blood_request_notifications.new_request}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_request_notifications: { ...p.blood_request_notifications, new_request: v },
                }))
              }
            />
            <ToggleSwitch
              label="Blood request approved"
              checked={prefs.blood_request_notifications.approved}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_request_notifications: { ...p.blood_request_notifications, approved: v },
                }))
              }
            />
            <ToggleSwitch
              label="Blood request rejected"
              checked={prefs.blood_request_notifications.rejected}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_request_notifications: { ...p.blood_request_notifications, rejected: v },
                }))
              }
            />
            <ToggleSwitch
              label="Blood request fulfilled"
              checked={prefs.blood_request_notifications.fulfilled}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_request_notifications: { ...p.blood_request_notifications, fulfilled: v },
                }))
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-[#2563EB]" />
              <div>
                <CardTitle>Donor Notifications</CardTitle>
                <CardDescription>Donor availability and eligibility updates.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100">
            <ToggleSwitch
              label="New donor available"
              checked={prefs.donor_notifications.new_donor}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  donor_notifications: { ...p.donor_notifications, new_donor: v },
                }))
              }
            />
            <ToggleSwitch
              label="Donor response received"
              checked={prefs.donor_notifications.response_received}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  donor_notifications: { ...p.donor_notifications, response_received: v },
                }))
              }
            />
            <ToggleSwitch
              label="Donor eligibility update"
              checked={prefs.donor_notifications.eligibility_update}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  donor_notifications: { ...p.donor_notifications, eligibility_update: v },
                }))
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#2563EB]" />
              <div>
                <CardTitle>Blood Bank Notifications</CardTitle>
                <CardDescription>Stock levels and blood bank responses.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100">
            <ToggleSwitch
              label="Blood bank inventory updates"
              checked={prefs.blood_bank_notifications.inventory_updates}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_bank_notifications: { ...p.blood_bank_notifications, inventory_updates: v },
                }))
              }
            />
            <ToggleSwitch
              label="Blood availability alerts"
              checked={prefs.blood_bank_notifications.availability_alerts}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_bank_notifications: { ...p.blood_bank_notifications, availability_alerts: v },
                }))
              }
            />
            <ToggleSwitch
              label="Blood bank response received"
              checked={prefs.blood_bank_notifications.response_received}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  blood_bank_notifications: { ...p.blood_bank_notifications, response_received: v },
                }))
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#C62828]" />
              <div>
                <CardTitle>Emergency Notifications</CardTitle>
                <CardDescription>Critical shortages and urgent ER alerts.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100">
            <ToggleSwitch
              label="Emergency blood request alerts"
              checked={prefs.emergency_notifications.emergency_alerts}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  emergency_notifications: { ...p.emergency_notifications, emergency_alerts: v },
                }))
              }
            />
            <ToggleSwitch
              label="Critical blood shortage alerts"
              checked={prefs.emergency_notifications.critical_shortage}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  emergency_notifications: { ...p.emergency_notifications, critical_shortage: v },
                }))
              }
            />
            <ToggleSwitch
              label="Urgent blood availability updates"
              checked={prefs.emergency_notifications.urgent_availability}
              onChange={(v) =>
                setPrefs((p) => ({
                  ...p,
                  emergency_notifications: {
                    ...p.emergency_notifications,
                    urgent_availability: v,
                  },
                }))
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
