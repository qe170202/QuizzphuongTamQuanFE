export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  avatar?: string;
  department?: string;
  departmentId?: number;
  employeeCode?: string;
  position?: string;
  mustChangePassword?: boolean;
}

export interface Department {
  id: number;
  departmentCode: string;
  departmentName: string;
  isActive?: boolean;
  employeeCount?: number;
  subDepartments?: Department[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  username?: string;
  fullName: string;
  departmentId: number;
  departmentName?: string;
  position?: string;
  email?: string;
  phoneNumber?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Phase 2+: KpiPeriod, KpiCategory, KpiCriteria, WorkTask, KpiScore, WorkSchedule types sẽ được thêm vào đây

export interface Evidence {
  id: string;
  fileName: string;
  contentType?: string;
  size: number;
  description?: string;
  downloadUrl?: string;
  uploadedAt: string;
}

export interface Progress {
  id: number;
  employeeId: number;
  employeeName: string;
  progressPercent: number;
  note?: string;
  createdAt: string;
}

export interface TaskCategory {
  id: number;
  name: string;
  code?: string;
  description?: string;
  color?: string;
  displayOrder: number;
  isActive: boolean;
  departmentId: number;
  departmentName?: string;
  taskCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface Task {
  id: number;
  taskCode: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  assignedToName: string;
  departmentName: string;
  taskCategoryId?: number;
  taskCategoryName?: string;
  taskCategoryColor?: string;
  latestProgress?: number;
  maxScore?: number;
  achievedScore?: number;
  isOverdue?: boolean;
  isSelfReported?: boolean;
  sourceReference?: string;
  sourceType?: string;
  notes?: string;
  createdAt: string;
  evidences?: Evidence[];
  progresses?: Progress[];
}

export interface WorkSchedule {
  id: number;
  // Các trường lịch công tác phòng ban
  scheduleDate: string;           // Ngày
  session: string;                // Buổi: Sáng | Chiều | Tối | Cả ngày
  startTime?: string;             // Giờ (HH:mm:ss)
  content: string;                // Nội dung
  chairman?: string;              // Chủ trì
  location?: string;              // Địa điểm
  attendees?: string;             // Tham dự

  departmentId: number;
  departmentName?: string;

  status: string;                 // Scheduled | Cancelled | Completed

  createdByAdminId?: number;
  createdByEmployeeId?: number;
  createdByName?: string;
  createdAt: string;
  updatedAt?: string;
}
