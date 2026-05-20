import axios, { AxiosError, AxiosResponse } from 'axios';
import { PurchaseRequisition, DashboardStats, PRItem ,Item,Department,Vendor,Location,Subsidiary} from '../types';

/**
 * API service for TracknOW Purchase Requisition System
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api/v1';
const REQUEST_TIMEOUT = 30000;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

/**
 * Request interceptor - adds auth token
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    (config as any).metadata = { startTime: Date.now() };
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        headers: config.headers,
        data: config.data
      });
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor - handles errors and logging
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (process.env.NODE_ENV === 'development' && (response.config as any).metadata) {
      const duration = Date.now() - (response.config as any).metadata.startTime;
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url} (${duration}ms)`, {
        status: response.status,
        data: response.data
      });
    }
    
    return response;
  },
  (error: AxiosError) => {
    if (process.env.NODE_ENV === 'development') {
      console.error('❌ API Error:', {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        message: error.message,
        data: error.response?.data
      });
    }

    if (error.response?.status === 401) {
      console.warn('🔒 Authentication failed - redirecting to login');
      localStorage.removeItem('authToken');
      localStorage.removeItem('tracknow_user');
      
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }

    if (error.response?.status && error.response.status >= 500) {
      console.error('🔥 Server error detected:', error.response.status);
    }

    if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      console.error('🌐 Network error - server may be unavailable');
    }

    return Promise.reject(error);
  }
);

export interface CreatePRRequest {
  employeeId: string;
  employeeName: string;
  department: string;
  location: string;
  subsidiary: string;
  requiredDate: Date;
  purpose: string;
  items: PRItem[];
  totalAmount: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    department?: string;
    location?: string;
    subsidiary?: string;
    isApprover: boolean;
  };
  message?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  pr?: T;
  prs?: T;
  stats?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

class ApiService {
  
  /**
   * User authentication
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Login failed');
      }
      
      return response.data;
    } catch (error) {
      console.error('Login API error:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.warn('Server logout failed:', error);
    } finally {
      localStorage.removeItem('authToken');
    }
  }

  async getProfile() {
    try {
      const response = await apiClient.get('/auth/profile');
      return response.data;
    } catch (error) {
      console.error('Profile fetch error:', error);
      throw error;
    }
  }

  /**
   * Purchase requisition operations
   */
  async createPR(prData: CreatePRRequest): Promise<PurchaseRequisition> {
    try {
      if (!prData.purpose?.trim()) {
        throw new Error('Purpose is required');
      }
      if (!prData.items?.length) {
        throw new Error('At least one item is required');
      }
      if (prData.totalAmount <= 0) {
        throw new Error('Total amount must be greater than 0');
      }

      const response = await apiClient.post<ApiResponse<PurchaseRequisition>>('/pr/create', prData);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to create purchase requisition');
      }
      
      return response.data.data || response.data.pr || (response.data as unknown as PurchaseRequisition);
    } catch (error) {
      console.error('Create PR API error:', error);
      throw error;
    }
  }

  async updatePR(prId: string, prData: CreatePRRequest): Promise<PurchaseRequisition> {
    try {
      if (!prData.purpose?.trim()) {
        throw new Error('Purpose is required');
      }
      if (!prData.items?.length) {
        throw new Error('At least one item is required');
      }
      if (prData.totalAmount <= 0) {
        throw new Error('Total amount must be greater than 0');
      }

      const response = await apiClient.post<ApiResponse<PurchaseRequisition>>(`/pr/${prId}/update`, prData);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to update  purchase requisition');
      }
      
      return response.data.data  || (response.data as unknown as PurchaseRequisition);
    } catch (error) {
      console.error('Update  PR API error:', error);
      throw error;
    }
  }

  async getEmployeePRs(employeeId: string): Promise<PurchaseRequisition[]> {
    try {
      const response = await apiClient.get<ApiResponse<PurchaseRequisition[]>>(`/pr/employee/${employeeId}`);
      return response.data.data || response.data.prs || (response.data as unknown as PurchaseRequisition[]);
    } catch (error) {
      console.error('Get Employee PRs API error:', error);
      throw error;
    }
  }

  async getEmployeeStats(employeeId: string): Promise<DashboardStats> {
    try {
      const response = await apiClient.get<ApiResponse<DashboardStats>>(`/pr/stats/employee/${employeeId}`);
      return response.data.data || response.data.stats || (response.data as unknown as DashboardStats);
    } catch (error) {
      console.error('Get Employee Stats API error:', error);
      throw error;
    }
  }

  async getPendingPRs(): Promise<PurchaseRequisition[]> {
    try {
      const response = await apiClient.get<ApiResponse<PurchaseRequisition[]>>('/pr/pending');
      return response.data.data || response.data.prs || (response.data as unknown as PurchaseRequisition[]);
    } catch (error) {
      console.error('Get Pending PRs API error:', error);
      throw error;
    }
  }

  async getApprovedPRs(): Promise<PurchaseRequisition[]> {
    try {
      const response = await apiClient.get<ApiResponse<PurchaseRequisition[]>>('/pr/approved');
      return response.data.data || response.data.prs || (response.data as unknown as PurchaseRequisition[]);
    } catch (error) {
      console.error('Get Approved PRs API error:', error);
      throw error;
    }
  }

  async getApproverStats(): Promise<DashboardStats> {
    try {
      const response = await apiClient.get<ApiResponse<DashboardStats>>('/pr/stats/approver');
      return response.data.data || response.data.stats || (response.data as unknown as DashboardStats);
    } catch (error) {
      console.error('Get Approver Stats API error:', error);
      throw error;
    }
  }

  async approvePR(prId: string, approverName: string, comments?: string): Promise<boolean> {
    try {
      const response = await apiClient.post<ApiResponse<boolean>>(`/pr/${prId}/approve`, {
        approverName,
        comments
      });
      return response.data.success;
    } catch (error) {
      console.error('Approve PR API error:', error);
      throw error;
    }
  }

  async rejectPR(prId: string, approverName: string, comments: string): Promise<boolean> {
    try {
      if (!comments?.trim()) {
        throw new Error('Rejection comments are required');
      }
      
      const response = await apiClient.post<ApiResponse<boolean>>(`/pr/${prId}/reject`, {
        approverName,
        comments
      });
      return response.data.success;
    } catch (error) {
      console.error('Reject PR API error:', error);
      throw error;
    }
  }

  async getPRById(prId: string): Promise<PurchaseRequisition> {
    try {
      const response = await apiClient.get<ApiResponse<PurchaseRequisition>>(`/pr/${prId}`);
      return response.data.data || response.data.pr || (response.data as unknown as PurchaseRequisition);
    } catch (error) {
      console.error('Get PR by ID API error:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await apiClient.get('/health');
      return response.status === 200;
    } catch (error) {
      console.warn('Health check failed:', error);
      return false;
    }
  }

  async getItems(): Promise<Item[]> {
  console.log('get item request Uma');
  try {
    const response = await apiClient.get('/items');
    console.log('');
    if (response.data.success) {
      return response.data.items;
    }
    throw new Error(response.data.message || 'Failed to fetch items');
  } catch (error) {
    console.error('getItems API error:', error);
    throw error;
  }
}
async getDepartments(): Promise<Department[]> {
  try {
    const response = await apiClient.get('/departments');
    return response.data;
  } catch (error) {
    console.error("getDepartments API error:", error);
    throw error;
  }
}
async getVendors(): Promise<Vendor[]> {
    try {
      const response = await apiClient.get('/data/vendors');
      if (response.data.success) {
        return response.data.vendors;
      }
      throw new Error(response.data.message || 'Failed to fetch vendors');
    } catch (error) {
      console.error('getVendors API error:', error);
      throw error;
    }
  }
   async getLocations(): Promise<Location[]> {
    try {
      const response = await apiClient.get('/data/locations');
      if (response.data.success) {
        return response.data.locations;
      }
      throw new Error(response.data.message || 'Failed to fetch locations');
    } catch (error) {
      console.error('getLocations API error:', error);
      throw error;
    }
  }
  async getSubsidiaries(): Promise<Subsidiary[]> {
    try {
      const response = await apiClient.get('/data/subsidiaries');
      if (response.data.success) {
        return response.data.subsidiaries;
      }
      throw new Error(response.data.message || 'Failed to fetch subsidiaries');
    } catch (error) {
      console.error('getSubsidiaries API error:', error);
    throw error;
  }
}
}

export const apiService = new ApiService();
export default apiService;