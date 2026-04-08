import type { Department, Employee, Exam, Question } from './types';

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
  return authToken;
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
  DEPARTMENTS: "/api/admin/departments",
  EMPLOYEES: "/api/admin/employees",
  EXAMS: "/api/exams",
  QUESTIONS: "/api/questions",
  SUBMIT_EXAM: "/api/submit-exam",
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
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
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
      const data = await res.json();
      console.log('[Login] API response:', data);
      
      const token = data.token || data.accessToken || data.access_token || data.jwt 
        || data.data?.token || data.data?.accessToken;
      if (token) {
        console.log('[Login] Token saved successfully');
        setAuthToken(token);
      }

      const userData = data.data || data;
      return {
        ok: true,
        data: {
          id: userData.id || userData.userId || 'admin',
          name: userData.name || userData.fullName || userData.username || username,
          role: 'admin' as const,
          email: userData.email || '',
          ...userData,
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
      const data = await res.json();
      return {
        ok: true,
        data: {
          id: data.id || data.userId || 'admin',
          name: data.name || data.fullName || 'Admin',
          role: 'admin' as const,
          email: data.email || '',
          ...data,
        },
      };
    } else {
      return { ok: false, data: null };
    }
  } catch {
    return { ok: false, data: null };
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
  employeeCode: string;
  fullName: string;
  departmentId: number;
  email?: string;
  phoneNumber?: string;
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

// ============================================================
// Exam & Quiz API (mock - chờ backend)
// ============================================================

export async function apiGetExams(): Promise<Exam[]> {
  return [
    { id: "1", code: "EX-2024-001", title: "Kỹ năng số cơ bản 2024", description: "Bắt buộc cho nhân viên mới", startDate: "2024-05-12", endDate: "2024-05-30", status: "published" as const, passingScore: 80, totalQuestions: 10, attempts: 850, totalAttempts: 1200 },
    { id: "2", code: "EX-2024-012", title: "An toàn thông tin quý II", description: "Chuyên đề nâng cao", startDate: "2024-05-20", endDate: "2024-06-15", status: "drafting" as const, passingScore: 75, totalQuestions: 10, attempts: 0, totalAttempts: 0 },
    { id: "3", code: "EX-2023-098", title: "Đánh giá ngoại ngữ P1", description: "Tất cả phòng ban", startDate: "2024-04-01", endDate: "2024-04-15", status: "ended" as const, passingScore: 50, totalQuestions: 10, attempts: 2100, totalAttempts: 2100 },
  ];
}

export async function apiGetQuestions(examId: string): Promise<Question[]> {
  return [
    { id: '1', text: 'Chuyển đổi số là gì?', options: [{ id: 'a', text: 'Chỉ là việc mua sắm máy tính mới' }, { id: 'b', text: 'Là quá trình thay đổi tổng thể và toàn diện' }, { id: 'c', text: 'Là việc cài đặt phần mềm diệt virus' }, { id: 'd', text: 'Là việc sử dụng mạng xã hội' }], correctOptionId: 'b' },
    { id: '2', text: 'Dữ liệu số đóng vai trò gì?', options: [{ id: 'a', text: 'Là tài nguyên quan trọng nhất' }, { id: 'b', text: 'Là gánh nặng lưu trữ' }, { id: 'c', text: 'Không có vai trò gì' }, { id: 'd', text: 'Chỉ dùng để báo cáo' }], correctOptionId: 'a' },
    { id: '3', text: 'An toàn thông tin là trách nhiệm của ai?', options: [{ id: 'a', text: 'Chỉ của bộ phận CNTT' }, { id: 'b', text: 'Chỉ của lãnh đạo' }, { id: 'c', text: 'Của tất cả mọi người' }, { id: 'd', text: 'Của nhà cung cấp dịch vụ' }], correctOptionId: 'c' },
  ];
}

export async function apiSubmitExam(examId: string, answers: Record<string, string>) {
  const questions = await apiGetQuestions(examId);
  const correctCount = questions.filter(q => answers[q.id] === q.correctOptionId).length;
  const score = Math.round((correctCount / questions.length) * 100);
  return { score, total: questions.length, passed: score >= 80 };
}
