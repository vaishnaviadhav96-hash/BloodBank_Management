"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BrainCircuit,
  TrendingUp,
  AlertTriangle,
  Target,
  MapPin,
  Droplet,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";
import { DemandForecastResponse } from "@/lib/demand-forecast";

const PIE_COLORS = [
  "#C62828",
  "#DC2626",
  "#EF4444",
  "#F59E0B",
  "#0EA5E9",
  "#16A34A",
  "#64748B",
  "#1E293B",
];

function formatDateTime(iso: string | null): string {
  if (!iso) return "No records yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export default function AIPredictionDashboardPage() {
  const [forecast, setForecast] = useState<DemandForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>("All Cities");
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadForecast = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let accessToken: string | null = null;
      try {
        const supabase = getSupabaseClient();
        const { data: sessionData } = await supabase.auth.getSession();
        accessToken = sessionData.session?.access_token ?? null;
      } catch {
        // Proceed without token; server enforces RLS
      }

      const headers: Record<string, string> = {};
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch("/api/ai-prediction", {
        method: "GET",
        headers,
        cache: "no-store",
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load live demand forecast.");
      }

      setForecast(data as DemandForecastResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load live demand forecast from Supabase."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadForecast();

    // Debounced realtime refresh on source table updates
    const scheduleRefresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        loadForecast();
      }, 1500);
    };

    let channel: ReturnType<ReturnType<typeof getSupabaseClient>["channel"]> | null =
      null;
    try {
      const supabase = getSupabaseClient();
      channel = supabase
        .channel("ai-prediction-live-sync")
        .on("postgres_changes", { event: "*", schema: "public", table: "blood_requests" }, scheduleRefresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "blood_inventory" }, scheduleRefresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "inventory_transactions" }, scheduleRefresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "donation_records" }, scheduleRefresh)
        .subscribe();
    } catch {
      // Ignore if realtime is unavailable
    }

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      if (channel) {
        try {
          getSupabaseClient().removeChannel(channel);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [loadForecast]);

  const cityFilterOptions = useMemo(() => {
    if (!forecast) return ["All Cities"];
    const topCities = forecast.cityForecasts.slice(0, 6).map((c) => c.city);
    return ["All Cities", ...topCities];
  }, [forecast]);

  const filteredCityData = useMemo(() => {
    if (!forecast) return [];
    if (selectedCity === "All Cities") return forecast.cityForecasts;
    return forecast.cityForecasts.filter((c) => c.city === selectedCity);
  }, [forecast, selectedCity]);

  const pieData = useMemo(() => {
    if (!forecast) return [];
    return forecast.bloodGroupForecasts.filter((bg) => bg.predicted30d > 0);
  }, [forecast]);

  const topDemandGroup = useMemo(() => {
    if (pieData.length === 0) return null;
    return [...pieData].sort((a, b) => b.predicted30d - a.predicted30d)[0];
  }, [pieData]);

  const criticalGroups = useMemo(() => {
    if (!forecast) return [];
    return forecast.bloodGroupForecasts
      .filter((bg) => bg.projectedShortage30d > 0)
      .map((bg) => bg.bloodGroup);
  }, [forecast]);

  const statusBadgeVariant =
    forecast?.metadata.modelStatus === "Active"
      ? "success"
      : forecast?.metadata.modelStatus === "Limited History"
      ? "warning"
      : "neutral";

  return (
    <DashboardShell
      title="AI Blood Demand Prediction"
      subtitle="Live time-series analytics for blood group demand, shortage alerts, and city-level trends"
      roleLabel="AI Forecasting Module"
      headerAction={
        <div className="flex items-center gap-2">
          <Badge variant={statusBadgeVariant} className="px-3 py-1">
            {loading
              ? "Loading Live Data..."
              : `Live Data • ${forecast?.metadata.modelStatus ?? "Unavailable"}`}
          </Badge>
          <Button variant="outline" size="sm" onClick={loadForecast} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      }
    >
      {error && (
        <Alert
          variant="danger"
          title="Forecast Error"
          description={error}
          className="mb-6"
        />
      )}

      {/* Live Metadata Status Strip */}
      {forecast && (
        <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-xs sm:grid-cols-5">
          <div>
            <p className="text-slate-400">Last Data Updated</p>
            <p className="mt-0.5 font-semibold text-[#1E293B]">
              {formatDateTime(forecast.metadata.lastDataUpdatedAt)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Last Prediction Generated</p>
            <p className="mt-0.5 font-semibold text-[#1E293B]">
              {formatDateTime(forecast.metadata.generatedAt)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Forecast Period</p>
            <p className="mt-0.5 font-semibold text-[#1E293B]">
              {forecast.metadata.forecastPeriod}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Data Availability</p>
            <p className="mt-0.5 font-semibold text-[#1E293B]">
              {forecast.metadata.dataAvailability} ({forecast.metadata.historicalDaysObserved} day(s))
            </p>
          </div>
          <div>
            <p className="text-slate-400">Model Status</p>
            <p className="mt-0.5 font-semibold text-[#1E293B]">
              {forecast.metadata.modelStatus} ({forecast.metadata.modelVersion})
            </p>
          </div>
        </div>
      )}

      {/* Honest Data Availability Warning when backtest history < 7 days */}
      {forecast && !forecast.backtest.sufficient && (
        <Alert
          variant="info"
          title="Insufficient Historical Data for Reliable Prediction"
          description={`Live database records are connected (${forecast.metadata.realizedRequestCount} fulfilled/dispatched request(s), ${forecast.metadata.standaloneIssueTxnCount} standalone issue transaction(s), ${forecast.metadata.verifiedDonationCount} verified accepted donation(s)). Accuracy metrics will activate automatically once at least 7 distinct days of historical demand exist.`}
          className="mb-6"
        />
      )}

      {/* Overall Blood Demand Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Predicted Monthly Demand
              </p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {forecast ? forecast.kpis.predicted30dDemand : "—"}{" "}
                <span className="text-sm font-normal text-slate-500">units</span>
              </p>
              <p className="text-xs text-[#C62828] mt-0.5 font-medium">
                {forecast
                  ? `7d: ${forecast.kpis.predicted7dDemand} • 90d: ${forecast.kpis.predicted90dDemand} units`
                  : "Calculating from Supabase..."}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <TrendingUp className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Current Network Stock</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {forecast ? forecast.kpis.currentNetworkStock : "—"}{" "}
                <span className="text-sm font-normal text-slate-500">units</span>
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {forecast
                  ? `Expected accepted supply (30d): +${forecast.kpis.expectedIncomingSupply30d}`
                  : "Across 8 blood groups"}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#1E293B]">
              <Droplet className="h-6 w-6 text-[#C62828]" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Active Shortage Alerts</p>
              <p className="mt-1 text-3xl font-bold text-[#DC2626]">
                {forecast ? forecast.kpis.activeShortageAlerts : "—"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {criticalGroups.length > 0
                  ? `Deficit groups: ${criticalGroups.join(", ")}`
                  : "No projected 30-day deficits"}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Model Accuracy</p>
              <p
                className={`mt-1 text-3xl font-bold ${
                  forecast?.kpis.modelAccuracyPct !== null && forecast?.kpis.modelAccuracyPct !== undefined
                    ? "text-[#16A34A]"
                    : "text-slate-400"
                }`}
              >
                {forecast?.kpis.modelAccuracyPct !== null &&
                forecast?.kpis.modelAccuracyPct !== undefined
                  ? `${forecast.kpis.modelAccuracyPct}%`
                  : "N/A"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {forecast?.backtest.sufficient
                  ? `MAE: ${forecast.backtest.mae} • WAPE: ${forecast.backtest.wape}%`
                  : "Needs ≥ 7 days of history"}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <Target className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Chart: Historical Demand vs Predicted Demand + Monthly Trends */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Monthly Demand Trends: Historical vs. Predicted</CardTitle>
            <CardDescription>
              Actual past demand (solid), future forecast after boundary (dashed), and verified incoming supply
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast?.monthlySeries ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="period" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="historical"
                    name="Historical Demand"
                    stroke="#1E293B"
                    strokeWidth={2.5}
                    connectNulls={false}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Predicted Demand"
                    stroke="#C62828"
                    strokeWidth={3}
                    strokeDasharray="6 3"
                    connectNulls={false}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="supply"
                    name="Verified / Projected Supply"
                    stroke="#16A34A"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart: High-Demand Blood Groups */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>High-Demand Blood Groups</CardTitle>
            <CardDescription>Share of live 30-day predicted demand</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {pieData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-center text-xs text-slate-500">
                No fulfilled/dispatched demand recorded yet to compute blood group demand share.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="sharePercent"
                      nameKey="bloodGroup"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell
                          key={entry.bloodGroup}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-2 justify-center">
              {topDemandGroup && (
                <Badge variant="danger">
                  Top Demand: {topDemandGroup.bloodGroup} ({topDemandGroup.sharePercent}%)
                </Badge>
              )}
              {criticalGroups.length > 0 && (
                <Badge variant="warning">
                  Deficit: {criticalGroups.join(", ")}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bar Chart: Blood Group-wise Demand Prediction + Shortage Alerts */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Blood Group-Wise Demand Prediction vs. Stock</CardTitle>
            <CardDescription>
              Live stock, predicted 30-day demand, and expected verified incoming supply
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            <div className="h-76 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecast?.bloodGroupForecasts ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bloodGroup" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="currentStock"
                    name="Current Stock"
                    fill="#16A34A"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expectedIncomingSupply30d"
                    name="Expected Supply (30d)"
                    fill="#0EA5E9"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="predicted30d"
                    name="Predicted Demand (30d)"
                    fill="#C62828"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {forecast && (
              <div className="overflow-x-auto border-t border-slate-100 pt-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 uppercase tracking-wider text-slate-400">
                      <th className="pb-2 pr-2">Group</th>
                      <th className="pb-2 px-2">Stock</th>
                      <th className="pb-2 px-2">Pred (30d)</th>
                      <th className="pb-2 px-2">Supply (30d)</th>
                      <th className="pb-2 px-2">Shortage / Surplus</th>
                      <th className="pb-2 pl-2 text-right">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {forecast.bloodGroupForecasts.map((bg) => (
                      <tr key={bg.bloodGroup}>
                        <td className="py-2 pr-2 font-bold text-[#C62828]">{bg.bloodGroup}</td>
                        <td className="py-2 px-2 font-medium text-[#1E293B]">{bg.currentStock}</td>
                        <td className="py-2 px-2 text-slate-600">{bg.predicted30d}</td>
                        <td className="py-2 px-2 text-slate-600">+{bg.expectedIncomingSupply30d}</td>
                        <td
                          className={`py-2 px-2 font-semibold ${
                            bg.projectedShortage30d > 0 ? "text-[#DC2626]" : "text-[#16A34A]"
                          }`}
                        >
                          {bg.projectedShortage30d > 0
                            ? `-${bg.projectedShortage30d} shortage`
                            : `+${bg.netBalance30d} surplus`}
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <Badge
                            variant={
                              bg.riskLevel === "Critical"
                                ? "danger"
                                : bg.riskLevel === "High" || bg.riskLevel === "Moderate"
                                ? "warning"
                                : "success"
                            }
                          >
                            {bg.riskLevel}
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

        {/* Blood Shortage Alerts */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Blood Shortage Alerts</CardTitle>
            <CardDescription>
              Projected Shortage = Predicted Demand − Available Stock − Expected Verified Supply
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            {!forecast || forecast.shortageAlerts.length === 0 ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-5 text-center text-xs text-slate-500">
                No active 30-day shortage alerts based on current stock and verified demand history.
              </div>
            ) : (
              forecast.shortageAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-red-200/80 bg-red-50/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={alert.severity === "Critical" ? "danger" : "warning"}>
                        {alert.severity}
                      </Badge>
                      <span className="font-bold text-[#1E293B]">
                        {alert.bloodGroup} • {alert.city}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#DC2626]">
                      -{alert.projectedDeficitUnits} units ({alert.timeframe})
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Available: {alert.availableUnits} • Predicted: {alert.predictedDemand30d} • Incoming: +{alert.expectedIncomingSupply30d}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {alert.recommendation}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* City-wise Demand Analysis + Prediction Accuracy Section */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>City-Wise Demand Analysis</CardTitle>
              <CardDescription>
                Actual hospital counts, city-attributed stock, and demand forecasts from Supabase
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cityFilterOptions.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    selectedCity === city
                      ? "bg-[#C62828] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {filteredCityData.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No city-level data available for the selected filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pr-3">City</th>
                      <th className="py-3 px-3">Predicted (30d)</th>
                      <th className="py-3 px-3">Available Stock</th>
                      <th className="py-3 px-3">Hospitals</th>
                      <th className="py-3 pl-3 text-right">Risk Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCityData.map((row) => (
                      <tr key={row.city} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-3 font-semibold text-[#1E293B]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#C62828]" />
                            {row.city}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-medium text-[#1E293B]">
                          {row.predictedUnits30d}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">
                          {row.availableUnits}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600">
                          {row.activeHospitals}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <Badge
                            variant={
                              row.riskLevel === "High Demand"
                                ? "danger"
                                : row.riskLevel === "Watch"
                                ? "warning"
                                : "success"
                            }
                          >
                            {row.riskLevel}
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

        {/* Prediction Accuracy Section */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-[#C62828]" />
              Prediction Accuracy
            </CardTitle>
            <CardDescription>
              Historical walk-forward backtesting metrics
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            {forecast?.backtest.sufficient ? (
              <>
                {[
                  {
                    label: "Backtest Accuracy (100 - WAPE)",
                    value:
                      forecast.backtest.accuracyPct !== null
                        ? `${forecast.backtest.accuracyPct}%`
                        : "N/A",
                    pct: Math.min(100, Math.round(forecast.backtest.accuracyPct ?? 0)),
                  },
                  {
                    label: "Mean Absolute Error (MAE)",
                    value: `${forecast.backtest.mae ?? 0} units/day`,
                    pct: Math.min(100, Math.max(8, 100 - Math.round((forecast.backtest.mae ?? 0) * 5))),
                  },
                  {
                    label: "Root Mean Squared Error (RMSE)",
                    value: `${forecast.backtest.rmse ?? 0} units/day`,
                    pct: Math.min(100, Math.max(8, 100 - Math.round((forecast.backtest.rmse ?? 0) * 5))),
                  },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-600">{metric.label}</span>
                      <span className="font-bold text-[#1E293B]">{metric.value}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#C62828]"
                        style={{ width: `${metric.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs leading-relaxed text-amber-900">
                <strong>Insufficient Historical Data for Reliable Prediction.</strong>
                <p className="mt-1">
                  Currently observed: {forecast?.metadata.historicalDaysObserved ?? 0} distinct day(s)
                  of demand history. Walk-forward MAE, RMSE, and WAPE require at least 7 days of historical data.
                </p>
              </div>
            )}
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-slate-500 border border-slate-100">
              <strong>Model:</strong> {forecast?.metadata.modelName ?? "SES / Moving Average"}
              <br />
              <strong>Source Policy:</strong> Only completed/dispatched requests, standalone blood issues, and verified accepted donations are used (no unverified donor registrations).
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
