export type ModuleKey =
  | 'dashboard'
  | 'inventory'
  | 'vendors'
  | 'billing'
  | 'projects'
  | 'crm'
  | 'reports'
  | 'users';

export interface ModulePermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

export type PermissionAction = keyof ModulePermission;

export interface AppUser {
  id: string;
  name: string;
  email: string;
  password: string;
  roleTitle: string;
  isAdmin: boolean;
  active: boolean;
  phone: string;
  initials: string;
  avatarBg: string;
  permissions: Record<ModuleKey, ModulePermission>;
}

// Module 1: Inventory & Stock
export interface MaterialCategory {
  id: string;
  name: string;
  description: string;
  colorTag: string;
}

export interface MaterialItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  size: string;
  color: string;
  specification: string;
  unit: string;
  currentStock: number;
  totalPurchased: number;
  totalIssued: number;
  minStockLevel: number;
  unitPrice: number;
  preferredVendorId: string;
  updatedAt: string;
}

export type StockTxType = 'IN' | 'OUT' | 'RETURN';

export interface StockTransaction {
  id: string;
  materialId: string;
  type: StockTxType;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  vendorId?: string;
  projectId?: string;
  contractorId?: string;
  issuedTo?: string;
  invoiceOrChallanNo: string;
  date: string;
  remarks: string;
  createdBy: string;
}

// Module 2: Vendor & Contractor Management
export type PartyType = 'Vendor' | 'Contractor' | 'Both';

export interface VendorContractor {
  id: string;
  name: string;
  partyType: PartyType;
  trade: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstNumber: string;
  address: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
  suppliedMaterialIds: string[];
  notes: string;
  createdAt: string;
}

export interface ContractorWorkRecord {
  id: string;
  contractorId: string;
  projectId: string;
  workTitle: string;
  description: string;
  workArea: string;
  startDate: string;
  expectedEndDate: string;
  contractValue: number;
  progress: number;
  status: 'Planned' | 'Ongoing' | 'Completed' | 'On Hold';
  notes: string;
}

// Module 3: Billing & Payment Management
export interface BillLineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface BillAttachment {
  name: string;
  size: number;
  type: string;
  dataUrl: string;
}

export interface BillRecord {
  id: string;
  billNumber: string;
  billDate: string;
  dueDate: string;
  billingMonth: string;
  partyType: 'Vendor' | 'Contractor';
  partyId: string;
  projectId: string;
  workRecordId?: string;
  title: string;
  lineItems: BillLineItem[];
  otherAdjustments: number;
  totalAmount: number;
  attachment?: BillAttachment;
  notes: string;
  createdBy: string;
}

export type PaymentMode = 'Bank Transfer' | 'UPI' | 'Cheque' | 'Cash';

export interface BillPayment {
  id: string;
  billId: string;
  partyId: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  referenceNo: string;
  remarks: string;
  recordedBy: string;
}

export interface StaffMember {
  id: string;
  name: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  monthlySalary: number;
  joinDate: string;
  status: 'Active' | 'Inactive';
}

export interface StaffPayment {
  id: string;
  staffId: string;
  month: string;
  baseAmount: number;
  bonusOrOvertime: number;
  deductionOrAdvance: number;
  netAmount: number;
  paidAmount: number;
  status: 'Pending' | 'Partial' | 'Paid';
  paymentDate?: string;
  paymentMode: PaymentMode;
  referenceNo: string;
  remarks: string;
}

// Module 4: Project & Flat Management
export interface ProjectSociety {
  id: string;
  name: string;
  code: string;
  location: string;
  projectType: 'Residential Society' | 'Commercial Complex' | 'Mixed Use';
  totalFloors: number;
  towers: string[];
  stage: 'Foundation' | 'Superstructure' | 'Finishing' | 'Ready to Move';
  progress: number;
  startDate: string;
  expectedCompletion: string;
  budget: number;
  description: string;
  accentColor: string;
}

export type FlatCategory = '1 BHK' | '2 BHK' | '3 BHK' | '4 BHK' | 'Penthouse' | 'Shop';
export type FlatStatus = 'Available' | 'Booked' | 'Sold';

export interface FlatBookingDetails {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  leadId?: string;
  bookingDate: string;
  saleDate?: string;
  bookingAmount: number;
  totalPaid: number;
  paymentPlan: string;
  notes: string;
}

export interface FlatUnit {
  id: string;
  projectId: string;
  flatNumber: string;
  tower: string;
  floor: number;
  category: FlatCategory;
  areaSqFt: number;
  basePrice: number;
  otherCharges: number;
  totalPrice: number;
  status: FlatStatus;
  booking?: FlatBookingDetails;
}

// Module 5: Customer Leads & CRM
export type LeadStatus = 'Interested' | 'Follow-up' | 'Booked' | 'Closed';

export interface LeadFollowUp {
  id: string;
  leadId: string;
  date: string;
  type: 'Call' | 'Site Visit' | 'WhatsApp' | 'Meeting';
  summary: string;
  outcome: string;
  nextFollowUpDate?: string;
  createdBy: string;
}

export interface LeadHistoryEntry {
  id: string;
  date: string;
  text: string;
  by: string;
}

export interface CustomerLead {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  source: 'Walk-in' | 'Website' | 'Broker' | 'Referral' | 'Social Media';
  budgetMin: number;
  budgetMax: number;
  preferredCategory: FlatCategory;
  preferredProjectId: string;
  preferredFlatId?: string;
  requirements: string;
  status: LeadStatus;
  assignedToUserId: string;
  nextFollowUpDate?: string;
  createdAt: string;
  followUps: LeadFollowUp[];
  history: LeadHistoryEntry[];
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  module: ModuleKey;
  title: string;
  detail: string;
  actor: string;
}

export interface AppState {
  users: AppUser[];
  currentUserId: string | null;
  categories: MaterialCategory[];
  materials: MaterialItem[];
  stockTransactions: StockTransaction[];
  vendors: VendorContractor[];
  workRecords: ContractorWorkRecord[];
  bills: BillRecord[];
  billPayments: BillPayment[];
  staff: StaffMember[];
  staffPayments: StaffPayment[];
  projects: ProjectSociety[];
  flats: FlatUnit[];
  leads: CustomerLead[];
  activities: ActivityEvent[];
}
