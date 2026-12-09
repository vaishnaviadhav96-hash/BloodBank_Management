"use client";

import React, { useState } from "react";
import {
  BrainCircuit,
  TrendingUp,
  AlertTriangle,
  Target,
  MapPin,
  Droplet,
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
import { Alert } from "@/components/ui/Alert";
import {
  SAMPLE_BLOOD_GROUP_DEMAND,
  SAMPLE_CITY_DEMAND,
  SAMPLE_MONTHLY_DEMAND,
  SAMPLE_SHORTAGE_ALERTS,
} from "@/data/mockData";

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

export default function AIPredictionDashboardPage() {
  const [selectedCity, setSelectedCity] = useState<string>("All Cities");

  const filteredCityData =
    selectedCity === "All Cities"
      ? SAMPLE_CITY_DEMAND
      : SAMPLE_CITY_DEMAND.filter((c) => c.city === selectedCity);

  const totalPredictedDemand = SAMPLE_BLOOD_GROUP_DEMAND.reduce(
    (sum, item) => sum + item.predictedDemand,
    0
  );
  const totalCurrentStock = SAMPLE_BLOOD_GROUP_DEMAND.reduce(
    (sum, item) => sum + item.currentStock,
    0
  );

  return (
    <DashboardShell
      title="AI Blood Demand Prediction"
      subtitle="Predictive analytics for blood group demand, shortage alerts, and city-level trends"
      roleLabel="AI Forecasting Module"
      headerAction={
        <Badge variant="warning" className="px-3 py-1">
          Sample Demonstration Data
        </Badge>
      }
    >
      {/* Clear Sample Data Notice */}
      <Alert
        variant="warning"
        title="Sample Demonstration Data Notice"
        description="All charts, demand forecasts, shortage alerts, and accuracy metrics on this page use synthetic sample demonstration data — not live ML model predictions."
        className="mb-6"
      />

      {/* Overall Blood Demand Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Predicted Monthly Demand
              </p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">
                {totalPredictedDemand} <span className="text-sm font-normal text-slate-500">units</span>
              </p>
              <p className="text-xs text-[#C62828] mt-0.5 font-medium">
                Sample Forecast (+12.4%)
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
                {totalCurrentStock} <span className="text-sm font-normal text-slate-500">units</span>
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Across 8 blood groups</p>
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
                {SAMPLE_SHORTAGE_ALERTS.length}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">High-risk groups: O-, AB-</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Model Accuracy (Sample)</p>
              <p className="mt-1 text-3xl font-bold text-[#16A34A]">92.4%</p>
              <p className="text-xs text-slate-400 mt-0.5">Demo benchmark R²: 0.91</p>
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
              Comparison of historical unit demand, AI predicted demand, and supply (Sample Data)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={SAMPLE_MONTHLY_DEMAND}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="historical"
                    name="Historical Demand"
                    stroke="#1E293B"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Predicted Demand (Sample)"
                    stroke="#C62828"
                    strokeWidth={3}
                    strokeDasharray="6 3"
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="supply"
                    name="Projected Supply"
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
            <CardDescription>Share of total predicted demand (Sample Data)</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={SAMPLE_BLOOD_GROUP_DEMAND}
                    dataKey="sharePercent"
                    nameKey="bloodGroup"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {SAMPLE_BLOOD_GROUP_DEMAND.map((entry, idx) => (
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
            <div className="mt-2 flex flex-wrap gap-2 justify-center">
              <Badge variant="danger">Top Demand: O+ (31%)</Badge>
              <Badge variant="warning">Critical Deficit: O-, AB-</Badge>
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
              Current available stock compared with predicted 30-day demand (Sample Data)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-76 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SAMPLE_BLOOD_GROUP_DEMAND}>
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
                    dataKey="predictedDemand"
                    name="Predicted Demand"
                    fill="#C62828"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Blood Shortage Alerts */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Blood Shortage Alerts</CardTitle>
            <CardDescription>
              Proactive deficit warnings generated from sample demand projections
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            {SAMPLE_SHORTAGE_ALERTS.map((alert) => (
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
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {alert.recommendation}
                </p>
              </div>
            ))}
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
                Regional demand vs. available inventory (Sample Demonstration Data)
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All Cities", "Mumbai", "Delhi", "Bengaluru", "Hyderabad"].map((city) => (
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
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">City</th>
                    <th className="py-3 px-3">Predicted Units</th>
                    <th className="py-3 px-3">Available Units</th>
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
                        {row.predictedUnits}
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
              Sample evaluation metrics (demonstration placeholder)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            {[
              { label: "Overall Forecast Accuracy", value: "92.4%", pct: 92 },
              { label: "Shortage Alert Precision", value: "89.7%", pct: 90 },
              { label: "7-Day Spike Recall", value: "94.1%", pct: 94 },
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
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-slate-500 border border-slate-100">
              <strong>Note:</strong> Metrics shown above illustrate the planned ML evaluation
              panel (e.g., Random Forest / XGBoost / LSTM time-series pipeline) using sample
              demonstration values.
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
