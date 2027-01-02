import { BloodGroup } from "@/types";
import { BLOOD_GROUPS } from "@/lib/utils";

export interface RawBloodRequest {
  id: string;
  blood_group: string;
  units_required: number;
  status: string;
  city: string | null;
  created_at: string;
}

export interface RawInventoryRow {
  blood_bank_id: string;
  blood_group: string;
  units: number;
  updated_at: string;
  city: string | null;
}

export interface RawInventoryTxn {
  id: string;
  blood_bank_id: string;
  blood_group: string;
  transaction_type: string;
  units: number;
  reference_id: string | null;
  created_at: string;
  city: string | null;
}

export interface RawDonationRecord {
  id: string;
  blood_group: string;
  donation_date: string;
  units_credited: number;
  inventory_added: boolean;
  created_at: string;
}

export interface RawHospital {
  id: string;
  city: string | null;
}

export interface DemandEvent {
  date: string; // YYYY-MM-DD
  bloodGroup: BloodGroup;
  units: number;
  city: string;
  source: "request" | "transaction";
}

export interface ForecastSeriesPoint {
  period: string;
  historical: number | null;
  predicted: number | null;
  supply: number | null;
  isForecast: boolean;
}

export interface BloodGroupForecast {
  bloodGroup: BloodGroup;
  currentStock: number;
  realizedDemand: number;
  pendingDemand: number;
  predicted7d: number;
  predicted30d: number;
  predicted90d: number;
  expectedIncomingSupply30d: number;
  projectedShortage30d: number; // max(0, predicted30d - currentStock - expectedIncomingSupply30d)
  netBalance30d: number; // currentStock + expectedIncomingSupply30d - predicted30d
  riskLevel: "Low" | "Moderate" | "High" | "Critical";
  sharePercent: number;
}

export interface CityForecast {
  city: string;
  predictedUnits30d: number;
  realizedUnits: number;
  pendingUnits: number;
  availableUnits: number;
  activeHospitals: number;
  riskLevel: "Stable" | "Watch" | "High Demand";
}

export interface LiveShortageAlert {
  id: string;
  bloodGroup: BloodGroup;
  city: string;
  availableUnits: number;
  predictedDemand30d: number;
  expectedIncomingSupply30d: number;
  projectedDeficitUnits: number;
  timeframe: string;
  severity: "Critical" | "Warning";
  recommendation: string;
}

export interface BacktestMetrics {
  sufficient: boolean;
  modelName: string;
  modelVersion: string;
  daysObserved: number;
  evaluationDays: number;
  mae: number | null;
  rmse: number | null;
  wape: number | null;
  accuracyPct: number | null;
  message: string;
}

export interface DemandForecastResponse {
  metadata: {
    generatedAt: string;
    lastDataUpdatedAt: string | null;
    forecastPeriod: string;
    dataAvailability: "Sufficient" | "Limited" | "Insufficient";
    modelName: string;
    modelVersion: string;
    modelStatus: "Active" | "Limited History" | "Insufficient Data";
    historicalDaysObserved: number;
    realizedRequestCount: number;
    pendingRequestCount: number;
    standaloneIssueTxnCount: number;
    verifiedDonationCount: number;
    rlsScopeNotes: string[];
  };
  kpis: {
    predicted7dDemand: number;
    predicted30dDemand: number;
    predicted90dDemand: number;
    currentNetworkStock: number;
    expectedIncomingSupply30d: number;
    activeShortageAlerts: number;
    modelAccuracyPct: number | null;
  };
  backtest: BacktestMetrics;
  monthlySeries: ForecastSeriesPoint[];
  bloodGroupForecasts: BloodGroupForecast[];
  cityForecasts: CityForecast[];
  shortageAlerts: LiveShortageAlert[];
}

const MODEL_VERSION = "v1.0.0-ts-ses-ma";
const MIN_BACKTEST_DAYS = 7;

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

function toMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7); // YYYY-MM
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return date.toLocaleString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  const yr = date.getUTCFullYear();
  const mo = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${yr}-${mo}`;
}

function normalizeCity(city: string | null | undefined): string {
  const trimmed = (city ?? "").trim();
  if (!trimmed) return "Unspecified";
  return trimmed
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function isValidBloodGroup(bg: string): bg is BloodGroup {
  return (BLOOD_GROUPS as readonly string[]).includes(bg);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function dayDiffInclusive(minDateKey: string, maxDateKey: string): number {
  const a = new Date(`${minDateKey}T00:00:00Z`).getTime();
  const b = new Date(`${maxDateKey}T00:00:00Z`).getTime();
  return Math.max(1, Math.floor((b - a) / (24 * 60 * 60 * 1000)) + 1);
}

/**
 * Simple Exponential Smoothing (SES) returning the one-step-ahead forecast
 * using ONLY historical values (no future leakage).
 */
function simpleExponentialSmoothing(values: number[], alpha = 0.35): number {
  if (values.length === 0) return 0;
  let level = values[0];
  for (let i = 1; i < values.length; i++) {
    level = alpha * values[i] + (1 - alpha) * level;
  }
  return Math.max(0, level);
}

/**
 * Walk-forward backtesting comparing SES against actual historical demand.
 * Only uses strictly past observations to predict each holdout day.
 */
function runBacktest(dailyTotals: number[], daysObserved: number): BacktestMetrics {
  if (dailyTotals.length < MIN_BACKTEST_DAYS) {
    return {
      sufficient: false,
      modelName: "Moving Average / Exponential Smoothing (SES)",
      modelVersion: MODEL_VERSION,
      daysObserved,
      evaluationDays: 0,
      mae: null,
      rmse: null,
      wape: null,
      accuracyPct: null,
      message: "Insufficient Historical Data for Reliable Prediction.",
    };
  }

  const evalCount = Math.min(Math.max(3, Math.floor(dailyTotals.length * 0.3)), 30);
  const splitIdx = dailyTotals.length - evalCount;

  let absErrSum = 0;
  let sqErrSum = 0;
  let actualSum = 0;

  for (let i = splitIdx; i < dailyTotals.length; i++) {
    const train = dailyTotals.slice(0, i);
    const pred = simpleExponentialSmoothing(train, 0.35);
    const actual = dailyTotals[i];
    const err = actual - pred;
    absErrSum += Math.abs(err);
    sqErrSum += err * err;
    actualSum += actual;
  }

  const mae = round2(absErrSum / evalCount);
  const rmse = round2(Math.sqrt(sqErrSum / evalCount));
  const wape = actualSum > 0 ? round1((absErrSum / actualSum) * 100) : null;
  const accuracyPct = wape !== null ? round1(Math.max(0, 100 - wape)) : null;

  return {
    sufficient: true,
    modelName:
      dailyTotals.length >= 28
        ? "Simple Exponential Smoothing (SES, α=0.35)"
        : "Weighted Moving Average / SES (α=0.35)",
    modelVersion: MODEL_VERSION,
    daysObserved,
    evaluationDays: evalCount,
    mae,
    rmse,
    wape,
    accuracyPct,
    message: `Walk-forward backtest across the last ${evalCount} day(s) of historical demand.`,
  };
}

export function computeDemandForecast(input: {
  requests: RawBloodRequest[];
  inventory: RawInventoryRow[];
  transactions: RawInventoryTxn[];
  donations: RawDonationRecord[];
  hospitals: RawHospital[];
  rlsScopeNotes?: string[];
  now?: Date;
}): DemandForecastResponse {
  const now = input.now ?? new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const currentMonthKey = toMonthKey(todayKey);

  // Track latest update timestamp across all source tables
  const timestamps: number[] = [];
  for (const r of input.requests) timestamps.push(Date.parse(r.created_at));
  for (const i of input.inventory) timestamps.push(Date.parse(i.updated_at));
  for (const t of input.transactions) timestamps.push(Date.parse(t.created_at));
  for (const d of input.donations) timestamps.push(Date.parse(d.created_at));
  const validTs = timestamps.filter((t) => Number.isFinite(t));
  const lastDataUpdatedAt =
    validTs.length > 0 ? new Date(Math.max(...validTs)).toISOString() : null;

  // 1. Build deduplicated realized demand events (never count future dates)
  const realizedRequests = input.requests.filter(
    (r) =>
      (r.status === "Completed" || r.status === "Dispatched") &&
      toDateKey(r.created_at) <= todayKey
  );
  const pendingRequests = input.requests.filter(
    (r) => r.status === "Pending" || r.status === "Matched"
  );

  const realizedRequestIds = new Set(realizedRequests.map((r) => `REQ-${r.id}`));
  const demandEvents: DemandEvent[] = [];

  for (const r of realizedRequests) {
    if (!isValidBloodGroup(r.blood_group)) continue;
    demandEvents.push({
      date: toDateKey(r.created_at),
      bloodGroup: r.blood_group,
      units: Math.max(0, Number(r.units_required ?? 0)),
      city: normalizeCity(r.city),
      source: "request",
    });
  }

  // Standalone blood issue/dispatch transactions not already linked to a realized blood request
  let standaloneIssueTxnCount = 0;
  for (const t of input.transactions) {
    if (toDateKey(t.created_at) > todayKey) continue;
    if (t.transaction_type !== "Issued" && t.transaction_type !== "Dispatched") continue;
    if (t.reference_id && realizedRequestIds.has(t.reference_id)) continue;
    if (!isValidBloodGroup(t.blood_group)) continue;

    standaloneIssueTxnCount += 1;
    demandEvents.push({
      date: toDateKey(t.created_at),
      bloodGroup: t.blood_group,
      units: Math.max(0, Number(t.units ?? 0)),
      city: normalizeCity(t.city),
      source: "transaction",
    });
  }

  // 2. Verified accepted supply only (NEVER unverified donor registrations)
  const acceptedDonations = input.donations.filter(
    (d) => d.inventory_added && d.donation_date <= todayKey
  );
  const verifiedSupplyByGroup = new Map<BloodGroup, number>();
  const verifiedSupplyByMonth = new Map<string, number>();

  for (const d of acceptedDonations) {
    if (!isValidBloodGroup(d.blood_group)) continue;
    const units = Math.max(0, Number(d.units_credited ?? 0));
    verifiedSupplyByGroup.set(
      d.blood_group,
      (verifiedSupplyByGroup.get(d.blood_group) ?? 0) + units
    );
    const mKey = toMonthKey(d.donation_date);
    verifiedSupplyByMonth.set(mKey, (verifiedSupplyByMonth.get(mKey) ?? 0) + units);
  }

  // Also include manual stock additions not already tied to verified donation bags (BAG-*)
  for (const t of input.transactions) {
    if (toDateKey(t.created_at) > todayKey) continue;
    if (t.transaction_type !== "Added") continue;
    if (t.reference_id?.startsWith("BAG-")) continue;
    if (!isValidBloodGroup(t.blood_group)) continue;
    const units = Math.max(0, Number(t.units ?? 0));
    verifiedSupplyByGroup.set(
      t.blood_group,
      (verifiedSupplyByGroup.get(t.blood_group) ?? 0) + units
    );
    const mKey = toMonthKey(toDateKey(t.created_at));
    verifiedSupplyByMonth.set(mKey, (verifiedSupplyByMonth.get(mKey) ?? 0) + units);
  }

  // 3. Determine actual observation window (days spanned by historical records)
  const allDemandDates = demandEvents.map((e) => e.date);
  const allSupplyDates = [
    ...acceptedDonations.map((d) => d.donation_date),
    ...input.transactions.filter((t) => toDateKey(t.created_at) <= todayKey).map((t) => toDateKey(t.created_at)),
  ];
  const distinctDemandDays = new Set(allDemandDates);
  const minDemandDate = allDemandDates.length > 0 ? [...allDemandDates].sort()[0] : todayKey;
  const minSupplyDate = allSupplyDates.length > 0 ? [...allSupplyDates].sort()[0] : todayKey;

  const demandWindowDays = allDemandDates.length > 0 ? dayDiffInclusive(minDemandDate, todayKey) : 0;
  const supplyWindowDays = allSupplyDates.length > 0 ? dayDiffInclusive(minSupplyDate, todayKey) : 0;
  const effectiveSupplyDays = Math.max(1, supplyWindowDays);

  // Build daily total demand series for backtesting
  const dailyTotalMap = new Map<string, number>();
  for (const e of demandEvents) {
    dailyTotalMap.set(e.date, (dailyTotalMap.get(e.date) ?? 0) + e.units);
  }
  const dailySeriesValues: number[] = [];
  if (demandWindowDays > 0) {
    const startMs = Date.parse(`${minDemandDate}T00:00:00Z`);
    const daysToBuild = Math.min(demandWindowDays, 365);
    for (let i = 0; i < daysToBuild; i++) {
      const key = new Date(startMs + i * 86400000).toISOString().slice(0, 10);
      dailySeriesValues.push(dailyTotalMap.get(key) ?? 0);
    }
  }

  const backtest = runBacktest(dailySeriesValues, distinctDemandDays.size);

  // 4. Current live stock by blood group and by city
  const stockByGroup = new Map<BloodGroup, number>();
  const stockByCity = new Map<string, number>();
  const stockByCityAndGroup = new Map<string, number>();
  for (const bg of BLOOD_GROUPS) stockByGroup.set(bg, 0);

  let currentNetworkStock = 0;
  for (const row of input.inventory) {
    const units = Math.max(0, Number(row.units ?? 0));
    currentNetworkStock += units;
    if (isValidBloodGroup(row.blood_group)) {
      stockByGroup.set(row.blood_group, (stockByGroup.get(row.blood_group) ?? 0) + units);
    }
    const city = normalizeCity(row.city);
    stockByCity.set(city, (stockByCity.get(city) ?? 0) + units);
    const cgKey = `${city}::${row.blood_group}`;
    stockByCityAndGroup.set(cgKey, (stockByCityAndGroup.get(cgKey) ?? 0) + units);
  }

  // 5. Per-blood-group realized demand, pending demand, and forecasts
  const realizedByGroup = new Map<BloodGroup, number>();
  const pendingByGroup = new Map<BloodGroup, number>();
  for (const bg of BLOOD_GROUPS) {
    realizedByGroup.set(bg, 0);
    pendingByGroup.set(bg, 0);
  }
  for (const e of demandEvents) {
    realizedByGroup.set(e.bloodGroup, (realizedByGroup.get(e.bloodGroup) ?? 0) + e.units);
  }
  for (const r of pendingRequests) {
    if (!isValidBloodGroup(r.blood_group)) continue;
    pendingByGroup.set(
      r.blood_group,
      (pendingByGroup.get(r.blood_group) ?? 0) + Math.max(0, Number(r.units_required ?? 0))
    );
  }

  // Forecast rate per blood group using SES on daily series when available
  const effectiveDemandDays = Math.max(1, demandWindowDays);
  const rawForecasts = BLOOD_GROUPS.map((bg) => {
    const realized = realizedByGroup.get(bg) ?? 0;
    const pending = pendingByGroup.get(bg) ?? 0;
    const currentStock = stockByGroup.get(bg) ?? 0;

    let dailyRate = 0;
    if (demandWindowDays >= 7) {
      const bgDailyMap = new Map<string, number>();
      for (const e of demandEvents) {
        if (e.bloodGroup === bg) {
          bgDailyMap.set(e.date, (bgDailyMap.get(e.date) ?? 0) + e.units);
        }
      }
      const startMs = Date.parse(`${minDemandDate}T00:00:00Z`);
      const daysToBuild = Math.min(demandWindowDays, 365);
      const bgSeries: number[] = [];
      for (let i = 0; i < daysToBuild; i++) {
        const key = new Date(startMs + i * 86400000).toISOString().slice(0, 10);
        bgSeries.push(bgDailyMap.get(key) ?? 0);
      }
      dailyRate = simpleExponentialSmoothing(bgSeries, 0.35);
    } else if (realized > 0) {
      dailyRate = realized / effectiveDemandDays;
    }

    const predicted7d = Math.round(dailyRate * 7);
    const predicted30d = Math.round(dailyRate * 30);
    const predicted90d = Math.round(dailyRate * 90);

    // Expected incoming supply based strictly on verified accepted supply rate
    const verifiedSupplyTotal = verifiedSupplyByGroup.get(bg) ?? 0;
    const expectedIncomingSupply30d =
      supplyWindowDays > 0
        ? Math.round((verifiedSupplyTotal / effectiveSupplyDays) * 30)
        : 0;

    const netBalance30d = currentStock + expectedIncomingSupply30d - predicted30d;
    const projectedShortage30d = Math.max(0, -netBalance30d);

    let riskLevel: BloodGroupForecast["riskLevel"] = "Low";
    if (projectedShortage30d > 0) {
      riskLevel = projectedShortage30d >= 10 || currentStock === 0 ? "Critical" : "High";
    } else if (currentStock === 0 && predicted30d === 0) {
      riskLevel = "Moderate";
    } else if (currentStock <= 10) {
      riskLevel = "Moderate";
    }

    return {
      bloodGroup: bg,
      currentStock,
      realizedDemand: realized,
      pendingDemand: pending,
      predicted7d,
      predicted30d,
      predicted90d,
      expectedIncomingSupply30d,
      projectedShortage30d,
      netBalance30d,
      riskLevel,
      sharePercent: 0,
    };
  });

  const predicted30dTotal = rawForecasts.reduce((s, r) => s + r.predicted30d, 0);
  const predicted7dTotal = rawForecasts.reduce((s, r) => s + r.predicted7d, 0);
  const predicted90dTotal = rawForecasts.reduce((s, r) => s + r.predicted90d, 0);
  const expectedIncomingSupplyTotal = rawForecasts.reduce(
    (s, r) => s + r.expectedIncomingSupply30d,
    0
  );

  const bloodGroupForecasts: BloodGroupForecast[] = rawForecasts.map((item) => ({
    ...item,
    sharePercent:
      predicted30dTotal > 0 ? round1((item.predicted30d / predicted30dTotal) * 100) : 0,
  }));

  // 6. Monthly Historical vs Predicted series (clean forecast boundary: null for future historical)
  const demandByMonth = new Map<string, number>();
  for (const e of demandEvents) {
    const mKey = toMonthKey(e.date);
    demandByMonth.set(mKey, (demandByMonth.get(mKey) ?? 0) + e.units);
  }

  const pastMonthKeys: string[] = [];
  for (let i = -2; i <= 0; i++) {
    pastMonthKeys.push(addMonths(currentMonthKey, i));
  }
  const historicalMonthsSet = new Set<string>([
    ...pastMonthKeys,
    ...demandByMonth.keys(),
    ...verifiedSupplyByMonth.keys(),
  ]);
  const sortedPastMonths = Array.from(historicalMonthsSet)
    .filter((m) => m <= currentMonthKey)
    .sort()
    .slice(-6);

  const monthlySeries: ForecastSeriesPoint[] = sortedPastMonths.map((mKey) => ({
    period: formatMonthLabel(mKey),
    historical: demandByMonth.get(mKey) ?? 0,
    predicted: mKey === currentMonthKey ? predicted30dTotal : null,
    supply: verifiedSupplyByMonth.get(mKey) ?? 0,
    isForecast: false,
  }));

  // Append next 3 forecast months (historical MUST be null, never 0)
  for (let i = 1; i <= 3; i++) {
    const futureMonth = addMonths(currentMonthKey, i);
    monthlySeries.push({
      period: `${formatMonthLabel(futureMonth)} (F)`,
      historical: null,
      predicted: predicted30dTotal,
      supply: expectedIncomingSupplyTotal,
      isForecast: true,
    });
  }

  // 7. City-wise demand analysis using real hospital, request, and location-attributed inventory
  const hospitalsByCity = new Map<string, number>();
  for (const h of input.hospitals) {
    const city = normalizeCity(h.city);
    hospitalsByCity.set(city, (hospitalsByCity.get(city) ?? 0) + 1);
  }

  const realizedByCity = new Map<string, number>();
  for (const e of demandEvents) {
    realizedByCity.set(e.city, (realizedByCity.get(e.city) ?? 0) + e.units);
  }

  const pendingByCity = new Map<string, number>();
  for (const r of pendingRequests) {
    const city = normalizeCity(r.city);
    pendingByCity.set(
      city,
      (pendingByCity.get(city) ?? 0) + Math.max(0, Number(r.units_required ?? 0))
    );
  }

  const allCities = new Set<string>([
    ...hospitalsByCity.keys(),
    ...realizedByCity.keys(),
    ...pendingByCity.keys(),
    ...stockByCity.keys(),
  ]);
  allCities.delete("Unspecified");

  const cityForecasts: CityForecast[] = Array.from(allCities)
    .map((city) => {
      const realized = realizedByCity.get(city) ?? 0;
      const pending = pendingByCity.get(city) ?? 0;
      const availableUnits = stockByCity.get(city) ?? 0;
      const activeHospitals = hospitalsByCity.get(city) ?? 0;
      const predictedUnits30d =
        realized > 0 ? Math.round((realized / effectiveDemandDays) * 30) : 0;

      let riskLevel: CityForecast["riskLevel"] = "Stable";
      if (predictedUnits30d > availableUnits && predictedUnits30d > 0) {
        riskLevel = "High Demand";
      } else if (pending > 0 || (availableUnits === 0 && activeHospitals > 0 && predictedUnits30d > 0)) {
        riskLevel = "Watch";
      }

      return {
        city,
        predictedUnits30d,
        realizedUnits: realized,
        pendingUnits: pending,
        availableUnits,
        activeHospitals,
        riskLevel,
      };
    })
    .sort(
      (a, b) =>
        b.predictedUnits30d - a.predictedUnits30d ||
        b.availableUnits - a.availableUnits ||
        b.activeHospitals - a.activeHospitals
    );

  // 8. Real Shortage Alerts (projected shortage = predicted30d - currentStock - expectedIncomingSupply30d)
  const shortageAlerts: LiveShortageAlert[] = [];

  for (const bg of bloodGroupForecasts) {
    if (bg.projectedShortage30d > 0) {
      // Find top city with realized demand for this blood group
      const cityUnits = new Map<string, number>();
      for (const e of demandEvents) {
        if (e.bloodGroup === bg.bloodGroup) {
          cityUnits.set(e.city, (cityUnits.get(e.city) ?? 0) + e.units);
        }
      }
      const topCity =
        Array.from(cityUnits.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Network-Wide";

      shortageAlerts.push({
        id: `alert-${bg.bloodGroup}`,
        bloodGroup: bg.bloodGroup,
        city: topCity,
        availableUnits: bg.currentStock,
        predictedDemand30d: bg.predicted30d,
        expectedIncomingSupply30d: bg.expectedIncomingSupply30d,
        projectedDeficitUnits: bg.projectedShortage30d,
        timeframe: "Next 30 days",
        severity:
          bg.projectedShortage30d >= 10 || bg.currentStock === 0 ? "Critical" : "Warning",
        recommendation:
          bg.currentStock === 0
            ? `Immediate replenishment required for ${bg.bloodGroup}: 0 units currently in stock against a ${bg.predicted30d}-unit 30-day forecast.`
            : `Schedule donor outreach or inter-bank transfer for ${bg.bloodGroup} to cover the projected ${bg.projectedShortage30d}-unit deficit.`,
      });
    }
  }

  shortageAlerts.sort((a, b) => b.projectedDeficitUnits - a.projectedDeficitUnits);

  const dataAvailability: DemandForecastResponse["metadata"]["dataAvailability"] =
    distinctDemandDays.size >= MIN_BACKTEST_DAYS
      ? "Sufficient"
      : demandEvents.length > 0
      ? "Limited"
      : "Insufficient";

  const modelStatus: DemandForecastResponse["metadata"]["modelStatus"] =
    dataAvailability === "Sufficient"
      ? "Active"
      : dataAvailability === "Limited"
      ? "Limited History"
      : "Insufficient Data";

  return {
    metadata: {
      generatedAt: now.toISOString(),
      lastDataUpdatedAt,
      forecastPeriod: "Next 7, 30 & 90 Days",
      dataAvailability,
      modelName: backtest.modelName,
      modelVersion: MODEL_VERSION,
      modelStatus,
      historicalDaysObserved: distinctDemandDays.size,
      realizedRequestCount: realizedRequests.length,
      pendingRequestCount: pendingRequests.length,
      standaloneIssueTxnCount,
      verifiedDonationCount: acceptedDonations.length,
      rlsScopeNotes: input.rlsScopeNotes ?? [],
    },
    kpis: {
      predicted7dDemand: predicted7dTotal,
      predicted30dDemand: predicted30dTotal,
      predicted90dDemand: predicted90dTotal,
      currentNetworkStock,
      expectedIncomingSupply30d: expectedIncomingSupplyTotal,
      activeShortageAlerts: shortageAlerts.length,
      modelAccuracyPct: backtest.accuracyPct,
    },
    backtest,
    monthlySeries,
    bloodGroupForecasts,
    cityForecasts,
    shortageAlerts,
  };
}
