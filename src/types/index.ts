export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type UserRole = "donor" | "patient" | "hospital" | "blood_bank";

export type AvailabilityStatus = "Available" | "Low Stock" | "Critical" | "Out of Stock";

export type RequestStatus = "Pending" | "Matched" | "Dispatched" | "Completed" | "Cancelled";

export type EmergencyPriority = "Critical" | "High" | "Standard";

export interface BloodStockMap {
  "A+": number;
  "A-": number;
  "B+": number;
  "B-": number;
  "AB+": number;
  "AB-": number;
  "O+": number;
  "O-": number;
}

export interface BloodBank {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  operatingHours: string;
  verified: boolean;
  rating: number;
  distanceKm?: number;
  stock: BloodStockMap;
  lastUpdated: string;
}

export interface BloodRequest {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  hospitalName: string;
  city: string;
  hospitalAddress: string;
  contactNumber: string;
  requiredDate: string;
  priority: EmergencyPriority;
  status: RequestStatus;
  notes?: string;
  createdAt: string;
}

export interface DonationRecord {
  id: string;
  date: string;
  bloodBankName: string;
  city: string;
  bloodGroup: BloodGroup;
  units: number;
  status: "Completed" | "Scheduled";
  certificateId?: string;
}

export interface DonorProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  bloodGroup: BloodGroup;
  lastDonationDate: string;
  nextEligibleDate: string;
  isEligible: boolean;
  totalDonations: number;
  livesImpacted: number;
  upcomingAppointment?: {
    date: string;
    time: string;
    location: string;
  };
}

export interface InventoryItem {
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  minThreshold: number;
  expiringSoon: number;
  lastRestocked: string;
}

export interface InventoryTransaction {
  id: string;
  timestamp: string;
  bloodGroup: BloodGroup;
  type: "Added" | "Issued" | "Dispatched" | "Expired Removed" | "Adjusted";
  units: number;
  quantityDelta?: number;
  balanceAfter?: number;
  referenceId?: string;
  actor: string;
  note: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: UserRole | "admin";
  city: string;
  bloodGroup?: BloodGroup;
  status: "Active" | "Pending Verification" | "Suspended";
  joinedAt: string;
}

export interface MonthlyDemandPoint {
  month: string;
  historical: number;
  predicted: number;
  supply: number;
}

export interface BloodGroupDemandPoint {
  bloodGroup: BloodGroup;
  currentStock: number;
  predictedDemand: number;
  shortageRisk: "Low" | "Moderate" | "High" | "Critical";
  sharePercent: number;
}

export interface CityDemandPoint {
  city: string;
  predictedUnits: number;
  availableUnits: number;
  activeHospitals: number;
  riskLevel: "Stable" | "Watch" | "High Demand";
}

export interface ShortageAlert {
  id: string;
  bloodGroup: BloodGroup;
  city: string;
  projectedDeficitUnits: number;
  timeframe: string;
  severity: "Critical" | "Warning";
  recommendation: string;
}
