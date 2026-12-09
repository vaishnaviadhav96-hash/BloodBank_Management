"use client";

import React, { useState } from "react";
import {
  Droplet,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Alert } from "@/components/ui/Alert";
import {
  SAMPLE_BLOOD_REQUESTS,
  SAMPLE_INVENTORY,
  SAMPLE_INVENTORY_TRANSACTIONS,
} from "@/data/mockData";
import {
  BLOOD_GROUPS,
  getAvailabilityBadgeVariant,
  getAvailabilityStatus,
  getPriorityBadgeVariant,
  getRequestStatusBadgeVariant,
} from "@/lib/utils";
import { BloodGroup, InventoryItem, InventoryTransaction } from "@/types";

export default function BloodBankDashboardPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>(SAMPLE_INVENTORY);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>(
    SAMPLE_INVENTORY_TRANSACTIONS
  );
  const [requests, setRequests] = useState(SAMPLE_BLOOD_REQUESTS);

  const [modalMode, setModalMode] = useState<"add" | "update" | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<BloodGroup>("O+");
  const [unitsInput, setUnitsInput] = useState("5");
  const [noteInput, setNoteInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalUnits = inventory.reduce((sum, item) => sum + item.unitsAvailable, 0);
  const expiringUnits = inventory.reduce((sum, item) => sum + item.expiringSoon, 0);
  const lowStockCount = inventory.filter(
    (item) => item.unitsAvailable <= item.minThreshold
  ).length;

  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.max(0, Number(unitsInput) || 0);

    setInventory((prev) =>
      prev.map((item) => {
        if (item.bloodGroup !== selectedGroup) return item;
        const nextUnits =
          modalMode === "add" ? item.unitsAvailable + amount : amount;
        return {
          ...item,
          unitsAvailable: nextUnits,
          lastRestocked: "2026-12-09",
        };
      })
    );

    const newTxn: InventoryTransaction = {
      id: `TXN-${Math.floor(302 + Math.random() * 600)}`,
      timestamp: "Just now",
      bloodGroup: selectedGroup,
      type: modalMode === "add" ? "Added" : "Adjusted",
      units: amount,
      actor: "Blood Bank Manager",
      note:
        noteInput.trim() ||
        (modalMode === "add" ? "Manual stock addition" : "Stock count updated"),
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setFeedback(
      `${modalMode === "add" ? "Added" : "Updated"} ${selectedGroup} stock (${amount} units).`
    );
    setModalMode(null);
    setNoteInput("");
  };

  const handleRemoveExpired = () => {
    if (expiringUnits === 0) {
      setFeedback("No expired or expiring units to remove.");
      return;
    }

    setInventory((prev) =>
      prev.map((item) => ({
        ...item,
        unitsAvailable: Math.max(0, item.unitsAvailable - item.expiringSoon),
        expiringSoon: 0,
      }))
    );

    const newTxn: InventoryTransaction = {
      id: `TXN-${Math.floor(302 + Math.random() * 600)}`,
      timestamp: "Just now",
      bloodGroup: "O+",
      type: "Expired Removed",
      units: expiringUnits,
      actor: "Lab QA Officer",
      note: `Cleared ${expiringUnits} expiring units across blood groups`,
    };
    setTransactions((prev) => [newTxn, ...prev]);
    setFeedback(`Removed ${expiringUnits} expiring units from active inventory.`);
  };

  const handleDispatchRequest = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "Dispatched" } : r))
    );
    setFeedback(`Request ${reqId} marked as Dispatched.`);
  };

  return (
    <DashboardShell
      title="Blood Bank Inventory Dashboard"
      subtitle="Manage blood group-wise stock, incoming requests, and transactions"
      roleLabel="Blood Bank Portal"
      headerAction={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRemoveExpired}
          >
            <Trash2 className="h-4 w-4 text-[#DC2626]" />
            Remove Expired ({expiringUnits})
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setModalMode("add");
              setUnitsInput("5");
            }}
          >
            <Plus className="h-4 w-4" />
            Add Blood Stock
          </Button>
        </div>
      }
    >
      {feedback && (
        <Alert
          variant="success"
          description={feedback}
          className="mb-6"
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Blood Units</p>
              <p className="mt-1 text-3xl font-bold text-[#1E293B]">{totalUnits}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#C62828]">
              <Droplet className="h-6 w-6 fill-current" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Available Units</p>
              <p className="mt-1 text-3xl font-bold text-[#16A34A]">
                {totalUnits - expiringUnits}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Low Stock Alerts</p>
              <p className="mt-1 text-3xl font-bold text-[#F59E0B]">{lowStockCount}</p>
              <p className="text-xs text-slate-400 mt-0.5">Groups below threshold</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-[#F59E0B]">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Expiring Soon</p>
              <p className="mt-1 text-3xl font-bold text-[#DC2626]">{expiringUnits}</p>
              <p className="text-xs text-slate-400 mt-0.5">Within 48 hours</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <Trash2 className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Blood Group-wise Inventory Table & Visual Indicators */}
      <Card className="mt-6">
        <CardHeader className="border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Blood Group-Wise Inventory</CardTitle>
            <CardDescription>
              Visual stock indicators and quick stock management (Sample Data)
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setModalMode("update");
              setUnitsInput("20");
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Update Stock Level
          </Button>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Blood Group</th>
                  <th className="py-3 px-3">Available Units</th>
                  <th className="py-3 px-3 w-48">Stock Level</th>
                  <th className="py-3 px-3">Expiring</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.map((item) => {
                  const status = getAvailabilityStatus(item.unitsAvailable);
                  const pct = Math.min(100, Math.round((item.unitsAvailable / 50) * 100));
                  const barColor =
                    status === "Available"
                      ? "bg-[#16A34A]"
                      : status === "Low Stock"
                      ? "bg-[#F59E0B]"
                      : "bg-[#DC2626]";

                  return (
                    <tr key={item.bloodGroup} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-3">
                        <span className="inline-flex h-8 w-11 items-center justify-center rounded-lg bg-red-50 font-bold text-[#C62828]">
                          {item.bloodGroup}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-[#1E293B]">
                        {item.unitsAvailable} units
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600">
                        {item.expiringSoon > 0 ? (
                          <span className="font-semibold text-[#DC2626]">
                            {item.expiringSoon} units
                          </span>
                        ) : (
                          "0"
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <Badge variant={getAvailabilityBadgeVariant(status)}>
                          {status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedGroup(item.bloodGroup);
                            setUnitsInput(String(item.unitsAvailable));
                            setModalMode("update");
                          }}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Incoming Requests + Recent Inventory Transactions */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Incoming Blood Requests</CardTitle>
            <CardDescription>Hospital & patient requests awaiting dispatch</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {req.id}
                    </span>
                    <Badge variant="primary">
                      {req.bloodGroup} • {req.unitsRequired}u
                    </Badge>
                    <Badge variant={getPriorityBadgeVariant(req.priority)}>
                      {req.priority}
                    </Badge>
                  </div>
                  <p className="mt-1.5 font-semibold text-[#1E293B]">
                    {req.hospitalName} ({req.city})
                  </p>
                  <p className="text-xs text-slate-500">Patient: {req.patientName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={getRequestStatusBadgeVariant(req.status)}>
                    {req.status}
                  </Badge>
                  {req.status === "Pending" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleDispatchRequest(req.id)}
                    >
                      Dispatch
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Recent Inventory Transactions</CardTitle>
            <CardDescription>Audit log of stock additions, dispatches & removals</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-2">Time</th>
                    <th className="py-2.5 px-2">Group</th>
                    <th className="py-2.5 px-2">Type</th>
                    <th className="py-2.5 pl-2 text-right">Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((txn) => (
                    <tr key={txn.id}>
                      <td className="py-3 pr-2">
                        <p className="text-xs font-medium text-[#1E293B]">{txn.timestamp}</p>
                        <p className="text-[11px] text-slate-400">{txn.note}</p>
                      </td>
                      <td className="py-3 px-2 font-bold text-[#C62828]">
                        {txn.bloodGroup}
                      </td>
                      <td className="py-3 px-2">
                        <Badge
                          variant={
                            txn.type === "Added"
                              ? "success"
                              : txn.type === "Expired Removed"
                              ? "danger"
                              : "info"
                          }
                        >
                          {txn.type}
                        </Badge>
                      </td>
                      <td className="py-3 pl-2 text-right font-semibold text-[#1E293B]">
                        {txn.type === "Added" ? `+${txn.units}` : txn.units}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add / Update Stock Modal */}
      <Modal
        isOpen={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={modalMode === "add" ? "Add Blood Stock" : "Update Blood Stock"}
        subtitle="Update blood group inventory (Sample frontend state)"
      >
        <form onSubmit={handleSaveStock} className="space-y-4">
          <Select
            label="Blood Group"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value as BloodGroup)}
            options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
          />
          <Input
            label={modalMode === "add" ? "Units to Add" : "New Total Units"}
            type="number"
            min={0}
            value={unitsInput}
            onChange={(e) => setUnitsInput(e.target.value)}
            required
          />
          <Input
            label="Transaction Note"
            placeholder="e.g., Voluntary blood drive batch #22"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Inventory
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
