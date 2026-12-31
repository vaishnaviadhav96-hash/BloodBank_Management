"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  PhoneCall,
  Clock,
  Droplet,
  Building2,
  Filter,
  AlertCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Alert } from "@/components/ui/Alert";
import { getSupabaseClient } from "@/lib/supabase";
import {
  BLOOD_GROUPS,
  getAvailabilityBadgeVariant,
  getAvailabilityStatus,
} from "@/lib/utils";
import { BloodBank, BloodGroup } from "@/types";

const EMPTY_STOCK: Record<BloodGroup, number> = {
  "A+": 0,
  "A-": 0,
  "B+": 0,
  "B-": 0,
  "AB+": 0,
  "AB-": 0,
  "O+": 0,
  "O-": 0,
};

function FindBloodContent() {
  const searchParams = useSearchParams();
  const initialGroup = (searchParams.get("group") as BloodGroup) || "O+";
  const initialCity = searchParams.get("city") || "";

  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>(
    BLOOD_GROUPS.includes(initialGroup) ? initialGroup : "O+"
  );
  const [cityQuery, setCityQuery] = useState(initialCity);
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadRegisteredBloodBanks = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const supabase = getSupabaseClient();
        const { data: banksData, error: banksError } = await supabase
          .from("blood_banks")
          .select(
            "id, user_id, blood_bank_name, blood_bank_contact, blood_bank_email, verification_status, is_blocked"
          )
          .order("blood_bank_name", { ascending: true });

        if (banksError) throw banksError;

        const visibleBanks = (banksData ?? []).filter((b) => !b.is_blocked);
        if (visibleBanks.length === 0) {
          if (active) setBloodBanks([]);
          return;
        }

        const userIds = Array.from(
          new Set(visibleBanks.map((b) => b.user_id).filter(Boolean))
        ) as string[];
        const bankIds = visibleBanks.map((b) => b.id);

        const [{ data: profilesData }, { data: inventoryData }] = await Promise.all([
          userIds.length > 0
            ? supabase
                .from("profiles")
                .select("id, address, city, mobile, email")
                .in("id", userIds)
            : Promise.resolve({ data: [] as Array<{ id: string; address: string | null; city: string | null; mobile: string | null; email: string | null }> }),
          bankIds.length > 0
            ? supabase
                .from("blood_inventory")
                .select("blood_bank_id, blood_group, units")
                .in("blood_bank_id", bankIds)
            : Promise.resolve({ data: [] as Array<{ blood_bank_id: string; blood_group: string; units: number }> }),
        ]);

        const profileMap = new Map(
          (profilesData ?? []).map((p) => [p.id, p])
        );
        const stockMap = new Map<string, Record<BloodGroup, number>>();

        for (const row of inventoryData ?? []) {
          const current = stockMap.get(row.blood_bank_id) ?? { ...EMPTY_STOCK };
          if (BLOOD_GROUPS.includes(row.blood_group as BloodGroup)) {
            current[row.blood_group as BloodGroup] = row.units ?? 0;
          }
          stockMap.set(row.blood_bank_id, current);
        }

        const mapped: BloodBank[] = visibleBanks.map((b) => {
          const profile = b.user_id ? profileMap.get(b.user_id) : undefined;
          const city = profile?.city?.trim() || "";
          const address = profile?.address?.trim() || city || "Address not provided";

          return {
            id: b.id,
            name: b.blood_bank_name,
            city,
            address,
            phone: b.blood_bank_contact?.trim() || profile?.mobile?.trim() || "Not provided",
            email: b.blood_bank_email?.trim() || profile?.email?.trim() || "",
            operatingHours: "24/7 Emergency Service",
            verified: b.verification_status === "approved",
            rating: 0,
            distanceKm: 0,
            lastUpdated: "Live",
            stock: stockMap.get(b.id) ?? { ...EMPTY_STOCK },
          };
        });

        if (active) setBloodBanks(mapped);
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load registered blood banks."
          );
          setBloodBanks([]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadRegisteredBloodBanks();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setTimeout(() => setIsSearching(false), 300);
  };

  const results = useMemo(() => {
    return bloodBanks.filter((bank) => {
      const units = bank.stock[selectedGroup];
      const status = getAvailabilityStatus(units);

      const matchesCity =
        !cityQuery.trim() ||
        bank.city.toLowerCase().includes(cityQuery.trim().toLowerCase()) ||
        bank.address.toLowerCase().includes(cityQuery.trim().toLowerCase()) ||
        bank.name.toLowerCase().includes(cityQuery.trim().toLowerCase());

      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && status === "Available") ||
        (availabilityFilter === "low" && status === "Low Stock") ||
        (availabilityFilter === "in_stock" && units > 0);

      return matchesCity && matchesAvailability;
    }).sort((a, b) => b.stock[selectedGroup] - a.stock[selectedGroup]);
  }, [bloodBanks, selectedGroup, cityQuery, availabilityFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="primary" className="mb-2">Registered Blood Directory</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-[#1E293B]">
            Find Available Blood Units
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search registered blood banks by blood group, city, and current availability status.
          </p>
        </div>
        <Link href="/emergency-request">
          <Button variant="danger" size="md">
            <AlertCircle className="h-4 w-4" />
            Create Emergency Request
          </Button>
        </Link>
      </div>

      {loadError && (
        <Alert
          variant="danger"
          description={loadError}
          className="mt-6"
        />
      )}

      {/* Search & Filters */}
      <Card className="mt-6">
        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-3">
              <Select
                label="Blood Group"
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value as BloodGroup)}
                options={BLOOD_GROUPS.map((bg) => ({ label: `Blood Group ${bg}`, value: bg }))}
              />
            </div>

            <div className="md:col-span-4">
              <Input
                label="City or Location"
                placeholder="e.g., Mumbai, Pune, Bengaluru, Delhi"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                leftIcon={<MapPin className="h-4 w-4" />}
              />
            </div>

            <div className="md:col-span-3">
              <Select
                label="Availability Filter"
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                options={[
                  { label: "All Blood Banks", value: "all" },
                  { label: "In Stock (> 0 units)", value: "in_stock" },
                  { label: "Available (> 15 units)", value: "available" },
                  { label: "Low Stock (6–15 units)", value: "low" },
                ]}
              />
            </div>

            <div className="md:col-span-2">
              <Button type="submit" variant="primary" className="w-full" size="md">
                <Search className="h-4 w-4" />
                Search
              </Button>
            </div>
          </form>

          {/* Quick Blood Group Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
              <Filter className="h-3.5 w-3.5" />
              Quick Group:
            </span>
            {BLOOD_GROUPS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setSelectedGroup(bg)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedGroup === bg
                    ? "bg-[#C62828] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-600">
            Showing <span className="font-bold text-[#1E293B]">{results.length}</span>{" "}
            blood bank{results.length === 1 ? "" : "s"} for{" "}
            <span className="font-bold text-[#C62828]">{selectedGroup}</span>
          </p>
        </div>

        {isLoading || isSearching ? (
          <LoadingSpinner label="Searching registered blood banks..." />
        ) : results.length === 0 ? (
          <EmptyState
            title="No registered blood banks found"
            description="Only registered blood banks are displayed here. Try clearing filters or submit an emergency request to alert nearby donors."
            action={
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCityQuery("");
                    setAvailabilityFilter("all");
                  }}
                >
                  Reset Filters
                </Button>
                <Link href="/emergency-request">
                  <Button variant="primary">Submit Emergency Request</Button>
                </Link>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.map((bank) => {
              const units = bank.stock[selectedGroup];
              const status = getAvailabilityStatus(units);
              const badgeVariant = getAvailabilityBadgeVariant(status);

              return (
                <Card key={bank.id} hoverable className="flex flex-col justify-between">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#C62828] shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <Badge variant={badgeVariant}>{status}</Badge>
                    </div>

                    <h3 className="mt-4 text-base font-bold text-[#1E293B]">{bank.name}</h3>

                    <div className="mt-3 space-y-2 text-sm text-slate-600">
                      <p className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{bank.address}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <PhoneCall className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>{bank.phone}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>{bank.operatingHours}</span>
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C62828] text-white font-bold text-sm">
                          <Droplet className="h-4 w-4 fill-current mr-0.5" />
                          {selectedGroup}
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Available Units</p>
                          <p className="text-base font-bold text-[#1E293B]">
                            {units} {units === 1 ? "Unit" : "Units"}
                          </p>
                        </div>
                      </div>
                      <Link href={`/emergency-request?group=${encodeURIComponent(selectedGroup)}&city=${encodeURIComponent(bank.city)}`}>
                        <Button variant="primary" size="sm">
                          Request
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function FindBloodPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<LoadingSpinner label="Loading blood search..." />}>
          <FindBloodContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
