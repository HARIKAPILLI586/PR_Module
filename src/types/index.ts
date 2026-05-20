export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  department: string;
  location: string;
  subsidiary: string;
  isApprover: boolean;
}

export interface PRItem {
  id?: string;
  item_name: string;
  item_code:string;
  account_name: string;
  account_code:string;
  item_description: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  vendor?: string;
  category?: string;
  itemObj?: Item;
  item_netsuite_internal_id?: string;
  vendor_netsuite_internal_id?: string;
}

export interface PurchaseRequisition {
  id?: string;
  prNumber?: string;
  documentNumber?: string;
  netsuiteJobId?: string; // NetSuite Job ID for client
  employeeId: string;
  employeeName: string;
  department: string;
  approval_level:number;
  locationName: string;
  subsidiaryName: string;
  requestedDate: Date;
  businessJustification:string;
  requiredDate: Date;
  purpose: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' |'DRAFT';
  approvalLevel?:number;
  approverName?: string;
  approvalDate?: Date;
  rejectionDate?: Date;
  comments?: string;
  nextApprover:string;
  approvers?:string[];
  items: PRItem[];
  totalAmount: number | string; // Can be string from database
  createdAt?: Date;
  updatedAt?: Date;
  lines?: PRItem[];
  netsuiteDocNumber?: string;
  rejectNotes?: string;

}

export interface DashboardStats {
  totalPRs: number;
  pendingPRs: number;
  approvedPRs: number;
  rejectedPRs: number;
  totalAmount: number;
}

export interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}
export interface Item {
  id: number;
  item_code: string;
  item_name: string;
  item_description?: string;
  category?: string;
  unit_price: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  netsuite_internal_id?: string;
}
export interface Department {
  id: number;
  name: string;
  internal_id?: string;
  department_head_id?: number;
  buyer_id?: number;
  netsuite_internal_id?: string;
}
export interface Vendor {
  id: string;
  netsuite_internal_id?: string;
  name: string;
  email?: string;
  phone?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Location {
  id: string;
  internal_id?: string;
  name: string;
  phone?: string;
  city?: string;
  state_province?: string;
  country?: string;
  netsuite_internal_id?: string;
  created_at?: string;
  updated_at?: string;
}
export interface Subsidiary {
  id: string;
  name: string;
  country: string;
  currency?: string;
  state?: string;
  parent_subsidiary_id?: number;
  netsuite_internal_id?: string;
  created_at?: string;
  updated_at?: string;
}
export type UserRole = 
  | 'EMPLOYEE'
  | 'Department Head'
  | 'BUYER'
  | 'Financial Manager'
  | 'CFO'
  | 'CEO';