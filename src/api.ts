import type { Department, Employee } from './types';

// API Base URL - Vite proxy sẽ chuyển tiếp /api -> https://localhost:7293
const API_BASE_URL = "";

// ============================================================
// Token Management
// ============================================================

let authToken: string | null = localStorage.getItem('auth_token');

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem('auth_token', token);
  } else {
    localStorage.removeItem('auth_token');
  }
}

export function getAuthToken(): string | null {
  return authToken || localStorage.getItem('auth_token');
}

export function clearAuth() {
  setAuthToken(null);
  localStorage.removeItem('user');
}

// ============================================================
// API Endpoints
// ============================================================

const ENDPOINTS = {
  ADMIN_LOGIN: "/api/admin/auth/login",
  ADMIN_ME: "/api/admin/auth/me",
  EMPLOYEE_LOGIN: "/api/employee/auth/login",
  EMPLOYEE_ME: "/api/employee/auth/me",
  DEPARTMENTS: "/api/admin/departments",
  EMPLOYEES: "/api/admin/employees",
  EMPLOYEE_API: "/api/employee",
  // Phase 3+: KPI, Tasks, Schedule endpoints sẽ được thêm vào đây
};

// ============================================================
// Helper functions
// ============================================================

function buildUrl(endpoint: string): string {
  return `${API_BASE_URL}${endpoint}`;
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function fetchOptions(options: RequestInit = {}): RequestInit {
  return {
    ...options,
    credentials: 'include' as RequestCredentials,
  };
}

/** Extract array from various API response formats */
function extractArray(json: any, debugLabel: string): any[] {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.items)) return json.items;
  if (Array.isArray(json?.result)) return json.result;
  if (json && typeof json === 'object') {
    for (const key of Object.keys(json)) {
      if (Array.isArray(json[key])) {
        console.log(`[${debugLabel}] Found array in key: "${key}"`);
        return json[key];
      }
    }
  }
  console.warn(`[${debugLabel}] Unexpected response format:`, json);
  return [];
}

// ============================================================
// Auth API
// ============================================================

export async function apiLogin(username: string, password: string) {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.ADMIN_LOGIN), fetchOptions({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }));

    if (res.ok) {
      const json = await res.json();
      console.log('[Login] API response:', json);
      // Backend trả về: { success, data: { accessToken, expiresAtUtc, user: { id, username, fullName, email, roles } } }
      const payload = json.data ?? json;
      const token = payload.accessToken || payload.token || payload.access_token;
      if (token) {
        console.log('[Login] Token saved successfully');
        setAuthToken(token);
      }
      const user = payload.user ?? payload;
      return {
        ok: true,
        data: {
          id: user.id ?? 'admin',
          name: user.fullName || user.username || username,
          role: 'admin' as const,
          email: user.email || '',
          roles: user.roles ?? [],
        },
      };
    } else {
      const errorData = await res.json().catch(() => null);
      return {
        ok: false,
        data: null,
        message: errorData?.message || errorData?.title || 'Tên đăng nhập hoặc mật khẩu không chính xác',
      };
    }
  } catch (err) {
    console.error('Login API error:', err);
    return { ok: false, data: null, message: 'Không thể kết nối đến server.' };
  }
}

export async function apiGetMe() {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.ADMIN_ME), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) {
      const json = await res.json();
      // Backend: { success, data: { id, username, fullName, email, roles } }
      const user = json.data ?? json;
      return {
        ok: true,
        data: {
          id: user.id ?? 'admin',
          name: user.fullName || user.username || 'Admin',
          role: 'admin' as const,
          email: user.email || '',
          roles: user.roles ?? [],
        },
      };
    } else {
      return { ok: false, data: null };
    }
  } catch {
    return { ok: false, data: null };
  }
}

export async function apiEmployeeLogin(username: string, password: string) {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.EMPLOYEE_LOGIN), fetchOptions({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    }));

    if (res.ok) {
      const json = await res.json();
      console.log('[Employee Login] API response:', json);
      // Backend: { success, data: { accessToken, expiresAtUtc, user: { id, username, fullName ... mustChangePassword } } }
      const payload = json.data ?? json;
      const token = payload.accessToken || payload.token || payload.access_token;
      if (token) {
        console.log('[Employee Login] Token saved successfully');
        setAuthToken(token);
      }
      const emp = payload.user ?? payload.employee ?? payload;
      return {
        ok: true,
        data: {
          id: emp.id ?? 'employee',
          name: emp.fullName || emp.username || username,
          role: 'employee' as const,
          email: emp.email || '',
          departmentId: emp.departmentId,
          position: emp.position,
          mustChangePassword: !!(emp.mustChangePassword ?? payload.mustChangePassword),
        },
      };
    } else {
      const errorData = await res.json().catch(() => null);
      return {
        ok: false,
        data: null,
        message: errorData?.message || errorData?.title || 'Mã cán bộ hoặc mật khẩu không chính xác',
      };
    }
  } catch (err) {
    console.error('Employee Login API error:', err);
    return { ok: false, data: null, message: 'Không thể kết nối đến server.' };
  }
}

export async function apiEmployeeGetMe() {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.EMPLOYEE_ME), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) {
      const json = await res.json();
      const emp = json.data ?? json;
      return {
        ok: true,
        data: {
          id: emp.id ?? 'employee',
          name: emp.fullName || emp.username || 'Cán bộ',
          role: 'employee' as const,
          email: emp.email || '',
          departmentId: emp.departmentId,
          position: emp.position,
          mustChangePassword: !!emp.mustChangePassword,
        },
      };
    } else {
      return { ok: false, data: null };
    }
  } catch {
    return { ok: false, data: null };
  }
}

export async function apiEmployeeChangePassword(currentPassword: string, newPassword: string) {
  try {
    const res = await fetch(buildUrl('/api/employee/auth/change-password'), fetchOptions({
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword, newPassword }),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, message: json.message || 'Đổi mật khẩu thành công' };
    } else {
      return { ok: false, message: json?.message || 'Không thể đổi mật khẩu' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

export async function apiResetEmployeePassword(id: number, newPassword?: string) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEES}/${id}/reset-password`), fetchOptions({
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ newPassword: newPassword || 'Tamquan@123', mustChangePassword: true }),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, message: json.message || 'Reset mật khẩu thành công' };
    } else {
      return { ok: false, message: json?.message || 'Không thể reset mật khẩu' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

// ============================================================
// Department API
// ============================================================

export async function apiGetDepartments() {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.DEPARTMENTS), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) {
      const json = await res.json();
      console.log('[Departments] GET response:', json);
      return extractArray(json, 'Departments');
    } else {
      console.error('Failed to fetch departments:', res.status);
      return [];
    }
  } catch (err) {
    console.error('Departments API error:', err);
    return [];
  }
}

export async function apiCreateDepartment(data: { departmentCode: string; departmentName: string }) {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.DEPARTMENTS), fetchOptions({
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }));
    if (res.ok) {
      const result = await res.json().catch(() => null);
      return { ok: true, data: result };
    } else {
      const errorData = await res.json().catch(() => null);
      return { ok: false, message: errorData?.message || errorData?.title || 'Không thể tạo phòng ban' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

export async function apiGetDepartmentById(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.DEPARTMENTS}/${id}`), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) return { ok: true, data: await res.json() };
    return { ok: false, data: null };
  } catch {
    return { ok: false, data: null };
  }
}

export async function apiUpdateDepartment(id: number, data: { departmentCode: string; departmentName: string }) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.DEPARTMENTS}/${id}`), fetchOptions({
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }));
    if (res.ok) {
      const result = await res.json().catch(() => null);
      return { ok: true, data: result };
    } else {
      const errorData = await res.json().catch(() => null);
      return { ok: false, message: errorData?.message || errorData?.title || 'Không thể cập nhật phòng ban' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

export async function apiToggleDepartmentStatus(id: number, isActive: boolean) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.DEPARTMENTS}/${id}/status`), fetchOptions({
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ isActive }),
    }));
    if (res.ok) return { ok: true };
    const errorData = await res.json().catch(() => null);
    return { ok: false, message: errorData?.message || errorData?.title || 'Không thể thay đổi trạng thái' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

export async function apiDeleteDepartment(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.DEPARTMENTS}/${id}`), fetchOptions({
      method: 'DELETE',
      headers: authHeaders(),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, message: json.message };
    }
    return { ok: false, message: json?.message || 'Không thể xóa phòng ban' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

// ============================================================
// Employee API
// ============================================================

export async function apiGetEmployees(params?: { keyword?: string; departmentId?: number; isActive?: boolean }) {
  try {
    const query = new URLSearchParams();
    if (params?.keyword) query.append('keyword', params.keyword);
    if (params?.departmentId != null) query.append('departmentId', String(params.departmentId));
    if (params?.isActive != null) query.append('isActive', String(params.isActive));
    
    const url = buildUrl(ENDPOINTS.EMPLOYEES) + (query.toString() ? `?${query}` : '');
    const res = await fetch(url, fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) {
      const json = await res.json();
      console.log('[Employees] GET response:', json);
      // Backend trả về: { success: true, message: "...", data: [...] }
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
      return extractArray(json, 'Employees');
    } else {
      console.error('Failed to fetch employees:', res.status);
      return [];
    }
  } catch (err) {
    console.error('Employees API error:', err);
    return [];
  }
}

/**
 * Tạo nhân viên mới
 * POST /api/admin/employees
 * Response: { success: true, message: "Tạo tài khoản cán bộ thành công.", data: result }
 */
export async function apiCreateEmployee(data: {
  employeeCode: string;
  username: string;
  initialPassword?: string;
  fullName: string;
  departmentId: number;
  position?: string;
  email?: string;
  phoneNumber?: string;
}) {
  try {
    const res = await fetch(buildUrl(ENDPOINTS.EMPLOYEES), fetchOptions({
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, data: json.data, message: json.message };
    } else {
      return { ok: false, message: json?.message || 'Không thể tạo nhân viên' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

/**
 * Lấy chi tiết nhân viên
 * GET /api/admin/employees/{id}
 * Response: { success: true, message: "...", data: result }
 */
export async function apiGetEmployeeById(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEES}/${id}`), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, data: json.data };
    }
    return { ok: false, data: null, message: json?.message || 'Không tìm thấy nhân viên' };
  } catch {
    return { ok: false, data: null, message: 'Không thể kết nối đến server' };
  }
}

/**
 * Cập nhật nhân viên
 * PUT /api/admin/employees/{id}
 * Response: { success: true, message: "Cập nhật hồ sơ cán bộ thành công.", data: result }
 */
export async function apiUpdateEmployee(id: number, data: {
  employeeCode?: string;
  username?: string;
  newPassword?: string;
  fullName: string;
  departmentId: number;
  position?: string;
  email?: string;
  phoneNumber?: string;
  isActive?: boolean;
}) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEES}/${id}`), fetchOptions({
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, data: json.data, message: json.message };
    } else {
      return { ok: false, message: json?.message || 'Không thể cập nhật nhân viên' };
    }
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

/**
 * Thay đổi trạng thái nhân viên
 * PATCH /api/admin/employees/{id}/status
 * Response: { success: true, message: "Mở lại/Khóa tài khoản cán bộ thành công.", data: result }
 */
export async function apiToggleEmployeeStatus(id: number, isActive: boolean) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEES}/${id}/status`), fetchOptions({
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ isActive }),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, message: json.message };
    }
    return { ok: false, message: json?.message || 'Không thể thay đổi trạng thái' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

/**
 * Xóa nhân viên ra khỏi hệ thống
 * DELETE /api/admin/employees/{id}
 * Response: { success: true, message: "Xóa cán bộ ra khỏi hệ thống thành công." }
 */
export async function apiDeleteEmployee(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEES}/${id}`), fetchOptions({
      method: 'DELETE',
      headers: authHeaders(),
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      return { ok: true, message: json.message };
    }
    return { ok: false, message: json?.message || 'Không thể xóa cán bộ' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

// ============================================================
// KPI API — sẽ được thêm vào Phase 3+
// ============================================================
// Phase 3B: apiGetTasks, apiCreateTask, apiUpdateTaskStatus, ...

// ============================================================
// Evidence API
// ============================================================

export async function apiUploadEvidence(taskId: number, file: File, description?: string) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('module', 'tasks');
    formData.append('referenceId', taskId.toString());
    // Note: description is currently not supported by the new generic FileAttachment entity, 
    // but we can omit it or append it if the backend handles it.

    const headers: Record<string, string> = {};
    const token = getAuthToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(buildUrl(`/api/files/upload`), {
      method: 'POST',
      headers,
      body: formData,
    });

    if (res.ok) {
      const json = await res.json();
      return { ok: true, data: json, message: 'Upload minh chứng thành công' };
    }
    const errText = await res.text();
    return { ok: false, message: errText || 'Không thể upload minh chứng' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

export async function apiGetEvidences(taskId: number) {
  try {
    const res = await fetch(buildUrl(`/api/files?module=tasks&referenceId=${taskId}`), fetchOptions({
      method: 'GET',
      headers: authHeaders(),
    }));
    if (res.ok) {
      const json = await res.json();
      return { ok: true, data: json };
    }
    return { ok: false, data: [], message: 'Không thể lấy danh sách minh chứng' };
  } catch {
    return { ok: false, data: [], message: 'Không thể kết nối đến server' };
  }
}

export async function apiDeleteEvidence(taskId: number, evidenceId: string) {
  try {
    const res = await fetch(buildUrl(`/api/files/${evidenceId}`), fetchOptions({
      method: 'DELETE',
      headers: authHeaders(),
    }));
    if (res.ok) {
      return { ok: true, message: 'Xóa minh chứng thành công' };
    }
    return { ok: false, message: 'Không thể xóa minh chứng' };
  } catch {
    return { ok: false, message: 'Không thể kết nối đến server' };
  }
}

// Phase 3D: apiGetKpiCategories, apiSelfScore, apiApproveScore, ...

// ============================================================
// Schedule API
// ============================================================

// ── Admin Schedule API ──────────────────────────────────────────

export async function apiGetSchedules(params?: {
  startDate?: string; endDate?: string;
  departmentId?: number; session?: string;
  page?: number; pageSize?: number;
}) {
  try {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.departmentId) query.append('departmentId', String(params.departmentId));
    if (params?.session) query.append('session', params.session);
    if (params?.page) query.append('page', String(params.page));
    if (params?.pageSize) query.append('pageSize', String(params.pageSize));

    const url = buildUrl('/api/admin/schedules') + (query.toString() ? `?${query}` : '');
    const res = await fetch(url, fetchOptions({ method: 'GET', headers: authHeaders() }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true, data: json.data as WorkScheduleItem[] };
    return { ok: false, data: [] as WorkScheduleItem[] };
  } catch {
    return { ok: false, data: [] as WorkScheduleItem[] };
  }
}

export async function apiCreateSchedule(data: {
  scheduleDate: string; session: string; startTime?: string;
  content: string; chairman?: string; location?: string;
  attendees?: string; departmentId?: number;
}) {
  try {
    const res = await fetch(buildUrl('/api/admin/schedules'), fetchOptions({
      method: 'POST', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true, data: json.data, message: json.message };
    return { ok: false, message: json?.message || 'Lỗi tạo lịch' };
  } catch {
    return { ok: false, message: 'Lỗi mạng' };
  }
}

export async function apiUpdateSchedule(id: number, data: {
  scheduleDate: string; session: string; startTime?: string;
  content: string; chairman?: string; location?: string;
  attendees?: string; status?: string;
}) {
  try {
    const res = await fetch(buildUrl(`/api/admin/schedules/${id}`), fetchOptions({
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true, data: json.data };
    return { ok: false, message: json?.message || 'Lỗi cập nhật lịch' };
  } catch {
    return { ok: false, message: 'Lỗi mạng' };
  }
}

export async function apiDeleteSchedule(id: number) {
  try {
    const res = await fetch(buildUrl(`/api/admin/schedules/${id}`), fetchOptions({
      method: 'DELETE', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true };
    return { ok: false, message: json?.message || 'Lỗi xóa lịch' };
  } catch {
    return { ok: false, message: 'Lỗi mạng' };
  }
}

// Alias type for schedule data from API
export type WorkScheduleItem = import('./types').WorkSchedule;

export async function apiGetNotifications(unreadOnly?: boolean) {
  try {
    const q = unreadOnly ? '?unreadOnly=true' : '';
    const res = await fetch(buildUrl(`/api/employee/notifications${q}`), fetchOptions({
      method: 'GET', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true, data: json.data };
    return { ok: false, data: [] };
  } catch {
    return { ok: false, data: [] };
  }
}

export async function apiMarkNotificationRead(id: number) {
  try {
    const res = await fetch(buildUrl(`/api/employee/notifications/${id}/read`), fetchOptions({
      method: 'PATCH', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    return { ok: res.ok && json?.success };
  } catch {
    return { ok: false };
  }
}

export async function apiMarkAllNotificationsRead() {
  try {
    const res = await fetch(buildUrl('/api/employee/notifications/read-all'), fetchOptions({
      method: 'PATCH', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    return { ok: res.ok && json?.success };
  } catch {
    return { ok: false };
  }
}

// ============================================================
// Dashboard & Reports API
// ============================================================

export async function apiGetDashboard() {
  try {
    const res = await fetch(buildUrl('/api/admin/dashboard'), fetchOptions({
      method: 'GET', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) return { ok: true, data: json.data };
    return { ok: false, data: null };
  } catch {
    return { ok: false, data: null };
  }
}

export function getExportTasksExcelUrl(params?: { departmentId?: number; status?: string; fromDate?: string; toDate?: string }) {
  const query = new URLSearchParams();
  if (params?.departmentId) query.append('departmentId', String(params.departmentId));
  if (params?.status) query.append('status', params.status);
  if (params?.fromDate) query.append('fromDate', params.fromDate);
  if (params?.toDate) query.append('toDate', params.toDate);
  return buildUrl(`/api/admin/reports/tasks-summary/export-excel${query.toString() ? `?${query}` : ''}`);
}

// ============================================================
// Department Manager API
// ============================================================

export async function apiGetDepartmentEmployees() {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/department/employees`), fetchOptions({ headers: authHeaders() }));
    if (res.ok) {
      const json = await res.json();
      return extractArray(json, 'Employees') || json.data?.items || json.data || [];
    }
    return [];
  } catch { return []; }
}

export async function apiGetDepartmentTasks(params?: { status?: string, priority?: string, taskCategoryId?: number | string, keyword?: string, assignedToEmployeeId?: number | string, page?: number, pageSize?: number }) {
  try {
    const qs = new URLSearchParams();
    if (params?.status) qs.append('status', params.status);
    if (params?.priority) qs.append('priority', params.priority);
    if (params?.taskCategoryId !== undefined && params?.taskCategoryId !== '') qs.append('taskCategoryId', params.taskCategoryId.toString());
    if (params?.keyword) qs.append('keyword', params.keyword);
    if (params?.assignedToEmployeeId) qs.append('assignedToEmployeeId', params.assignedToEmployeeId.toString());
    if (params?.page) qs.append('page', params.page.toString());
    if (params?.pageSize) qs.append('pageSize', params.pageSize.toString());
    
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/tasks/department?${qs.toString()}`), fetchOptions({ headers: authHeaders() }));
    if (res.ok) {
      const json = await res.json();
      return { ok: true, data: json.data };
    }
    return { ok: false, data: null };
  } catch { return { ok: false, data: null }; }
}

export async function apiCreateDepartmentTask(data: any) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/tasks/department`), fetchOptions({
      method: 'POST', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true, data: json?.data } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiUpdateDepartmentTask(id: number, data: any) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/tasks/department/${id}`), fetchOptions({
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true, data: json?.data } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiDeleteDepartmentTask(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/tasks/department/${id}`), fetchOptions({
      method: 'DELETE', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

// ── Task Category API (Mảng/Danh mục hồ sơ công việc) ────────
export async function apiGetDepartmentTaskCategories(): Promise<import('./types').TaskCategory[]> {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/task-categories`), fetchOptions({ headers: authHeaders() }));
    if (res.ok) {
      const json = await res.json();
      return json.data ?? [];
    }
    return [];
  } catch { return []; }
}

export async function apiCreateDepartmentTaskCategory(data: { name: string; code?: string; description?: string; color?: string; displayOrder?: number }) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/task-categories`), fetchOptions({
      method: 'POST', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true, data: json?.data } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiUpdateDepartmentTaskCategory(id: number, data: { name: string; code?: string; description?: string; color?: string; displayOrder?: number; isActive?: boolean }) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/task-categories/${id}`), fetchOptions({
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true, data: json?.data } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiDeleteDepartmentTaskCategory(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/task-categories/${id}`), fetchOptions({
      method: 'DELETE', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    return res.ok ? { ok: true } : { ok: false, message: json?.message };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiGetAdminTaskCategories(departmentId: number): Promise<import('./types').TaskCategory[]> {
  try {
    const res = await fetch(buildUrl(`/api/admin/task-categories?departmentId=${departmentId}`), fetchOptions({ headers: authHeaders() }));
    if (res.ok) {
      const json = await res.json();
      return json.data ?? [];
    }
    return [];
  } catch { return []; }
}

// ── Employee Schedule API (phòng ban) ──────────────────────────

export async function apiGetMyDepartmentSchedules(params?: {
  startDate?: string; endDate?: string; session?: string;
  page?: number; pageSize?: number;
}) {
  try {
    const qs = new URLSearchParams();
    if (params?.startDate) qs.append('startDate', params.startDate);
    if (params?.endDate) qs.append('endDate', params.endDate);
    if (params?.session) qs.append('session', params.session);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const url = buildUrl(`${ENDPOINTS.EMPLOYEE_API}/schedules`) + (qs.toString() ? `?${qs}` : '');
    const res = await fetch(url, fetchOptions({ method: 'GET', headers: authHeaders() }));
    if (res.ok) {
      const json = await res.json();
      return { ok: true, data: (json.data ?? []) as import('./types').WorkSchedule[] };
    }
    return { ok: false, data: [] as import('./types').WorkSchedule[] };
  } catch { return { ok: false, data: [] as import('./types').WorkSchedule[] }; }
}

export async function apiCreateEmployeeSchedule(data: {
  scheduleDate: string; session: string; startTime?: string;
  content: string; chairman?: string; location?: string; attendees?: string;
}) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/schedules`), fetchOptions({
      method: 'POST', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok && json?.success ? { ok: true, data: json.data, message: json.message } : { ok: false, message: json?.message ?? 'Lỗi tạo lịch' };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiUpdateEmployeeSchedule(id: number, data: {
  scheduleDate: string; session: string; startTime?: string;
  content: string; chairman?: string; location?: string;
  attendees?: string; status?: string;
}) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/schedules/${id}`), fetchOptions({
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(data)
    }));
    const json = await res.json().catch(() => null);
    return res.ok && json?.success ? { ok: true, data: json.data } : { ok: false, message: json?.message ?? 'Lỗi cập nhật' };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiDeleteEmployeeSchedule(id: number) {
  try {
    const res = await fetch(buildUrl(`${ENDPOINTS.EMPLOYEE_API}/schedules/${id}`), fetchOptions({
      method: 'DELETE', headers: authHeaders()
    }));
    const json = await res.json().catch(() => null);
    return res.ok && json?.success ? { ok: true } : { ok: false, message: json?.message ?? 'Lỗi xóa' };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiUploadEmployeeScheduleAttachment(file: File) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('module', 'schedules');
    
    const headers: Record<string, string> = {};
    const token = getAuthToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(buildUrl(`/api/files/upload`), fetchOptions({
      method: 'POST',
      headers,
      body: formData
    }));
    if (res.ok) {
      const json = await res.json();
      return { ok: true, fileId: json.id, objectKey: json.id };
    }
    const errText = await res.text();
    return { ok: false, message: errText || 'Lỗi upload' };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiDownloadEmployeeScheduleAttachment(fileId: string) {
  try {
    const res = await fetch(buildUrl(`/api/files/${fileId}/download`), fetchOptions({
      method: 'GET', headers: authHeaders()
    }));
    if (!res.ok) {
      const err = await res.text();
      return { ok: false, message: err || 'Lỗi lấy file' };
    }
    const rawBlob = await res.blob();
    const blob = new Blob([rawBlob], { type: res.headers.get('content-type') || 'application/pdf' });
    const url = URL.createObjectURL(blob);
    return { ok: true, url };
  } catch { return { ok: false, message: 'Lỗi kết nối' }; }
}

export async function apiSelfDeclareTask(data: {
  title: string;
  description?: string;
  taskCategoryId?: number | null;
  priority?: string;
  startDate?: string | null;
  dueDate?: string | null;
  maxScore?: number;
  sourceReference?: string;
}) {
  try {
    const res = await fetch(buildUrl('/api/employee/tasks/self-declare'), fetchOptions({
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }));
    const json = await res.json().catch(() => null);
    return res.ok && json?.success
      ? { ok: true, data: json.data, message: json.message }
      : { ok: false, message: json?.message || 'Lỗi tự khai báo nhiệm vụ' };
  } catch {
    return { ok: false, message: 'Lỗi kết nối máy chủ' };
  }
}

