"use client";

import React, { useEffect, useState } from "react";
import { Bell, Save, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";

interface AlertSettingsState {
  low_stock_threshold: number;
  critical_stock_threshold: number;
  expiry_alert_hours: number;
  enable_low_stock_alerts: boolean;
  enable_expiry_alerts: boolean;
  enable_hospital_request_alerts: boolean;
}

const DEFAULT_SETTINGS: AlertSettingsState = {
  low_stock_threshold: 10,
  critical_stock_threshold: 5,
  expiry_alert_hours: 48,
  enable_low_stock_alerts: true,
  enable_expiry_alerts: true,
  enable_hospital_request_alerts: true,
};

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-sm text-[#1E293B]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
          checked ? "bg-[#C62828]" : "bg-slate-200"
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

export function InventoryAlertSettingsSection({
  bloodBankId,
}: {
  bloodBankId: string | null;
}) {
  const [settings, setSettings] = useState<AlertSettingsState>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "danger"; text: string } | null>(
    null
  );

  useEffect(() => {
    const loadSettings = async () => {
      if (!bloodBankId) {
        setLoading(false);
        return;
      }
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from("inventory_alert_settings")
          .select(
            "low_stock_threshold, critical_stock_threshold, expiry_alert_hours, enable_low_stock_alerts, enable_expiry_alerts, enable_hospital_request_alerts"
          )
          .eq("blood_bank_id", bloodBankId)
          .maybeSingle();

        if (error) throw error;
        if (data) setSettings(data);
      } catch (err) {
        setFeedback({
          type: "danger",
          text: err instanceof Error ? err.message : "Failed to load alert settings.",
        });
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [bloodBankId]);

  const handleSave = async () => {
    if (!bloodBankId) {
      setFeedback({ type: "danger", text: "Blood bank record not found for this account." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from("inventory_alert_settings").upsert(
        {
          blood_bank_id: bloodBankId,
          ...settings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "blood_bank_id" }
      );
      if (error) throw error;
      setFeedback({ type: "success", text: "Inventory alert settings saved successfully." });
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof Error ? err.message : "Failed to save alert settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading alert settings...</p>;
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
          <h2 className="text-lg font-bold text-[#1E293B]">Inventory Alert Settings</h2>
          <p className="text-xs text-slate-500">
            Configure stock thresholds and automated alert preferences.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
          <Save className="mr-1.5 h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#C62828]" />
              <div>
                <CardTitle>Stock &amp; Expiry Thresholds</CardTitle>
                <CardDescription>Define when low-stock and expiry warnings trigger.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <Input
              label="Low Stock Threshold (Units)"
              type="number"
              min={1}
              value={String(settings.low_stock_threshold)}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  low_stock_threshold: Math.max(1, Number(e.target.value) || 1),
                }))
              }
            />
            <Input
              label="Critical Stock Threshold (Units)"
              type="number"
              min={1}
              value={String(settings.critical_stock_threshold)}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  critical_stock_threshold: Math.max(1, Number(e.target.value) || 1),
                }))
              }
            />
            <Input
              label="Expiry Alert Window (Hours)"
              type="number"
              min={1}
              value={String(settings.expiry_alert_hours)}
              onChange={(e) =>
                setSettings((p) => ({
                  ...p,
                  expiry_alert_hours: Math.max(1, Number(e.target.value) || 24),
                }))
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#C62828]" />
              <div>
                <CardTitle>Alert Channels</CardTitle>
                <CardDescription>Enable or disable automated notifications.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-3 divide-y divide-slate-100">
            <ToggleRow
              label="Enable Low Stock Alerts"
              checked={settings.enable_low_stock_alerts}
              onChange={(v) => setSettings((p) => ({ ...p, enable_low_stock_alerts: v }))}
            />
            <ToggleRow
              label="Enable Expiry Alerts"
              checked={settings.enable_expiry_alerts}
              onChange={(v) => setSettings((p) => ({ ...p, enable_expiry_alerts: v }))}
            />
            <ToggleRow
              label="Enable Hospital Request Alerts"
              checked={settings.enable_hospital_request_alerts}
              onChange={(v) => setSettings((p) => ({ ...p, enable_hospital_request_alerts: v }))}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
