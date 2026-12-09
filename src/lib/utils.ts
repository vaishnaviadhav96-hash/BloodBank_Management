import { AvailabilityStatus, BloodGroup, EmergencyPriority, RequestStatus } from "@/types";

export const BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function getAvailabilityStatus(units: number): AvailabilityStatus {
  if (units <= 0) return "Out of Stock";
  if (units <= 5) return "Critical";
  if (units <= 15) return "Low Stock";
  return "Available";
}

export function getAvailabilityBadgeVariant(
  status: AvailabilityStatus
): "success" | "warning" | "danger" | "neutral" {
  switch (status) {
    case "Available":
      return "success";
    case "Low Stock":
      return "warning";
    case "Critical":
    case "Out of Stock":
      return "danger";
    default:
      return "neutral";
  }
}

export function getPriorityBadgeVariant(
  priority: EmergencyPriority
): "danger" | "warning" | "info" {
  switch (priority) {
    case "Critical":
      return "danger";
    case "High":
      return "warning";
    case "Standard":
      return "info";
  }
}

export function getRequestStatusBadgeVariant(
  status: RequestStatus
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (status) {
    case "Completed":
      return "success";
    case "Dispatched":
    case "Matched":
      return "info";
    case "Pending":
      return "warning";
    case "Cancelled":
      return "danger";
    default:
      return "neutral";
  }
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePhone(phone: string): boolean {
  return /^[+]?[\d\s\-()]{10,15}$/.test(phone.trim());
}
