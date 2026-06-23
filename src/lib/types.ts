// ============ Core API response ============
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============ Auth / User ============
export type UserRole = "admin" | "karyawan";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  readNotifs?: string;
  // employee fields (present when role === 'karyawan')
  department?: string;
  position?: string;
  shift?: string;
  status?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  position: string;
  shift: string;
  status: string; // active | on-leave | inactive
  joinDate: string;
  avatar: string;
  password?: string;
  leaveBalance: string | number;
  readNotifs?: string;
}

// ============ Attendance ============
export interface Attendance {
  id: string | null;
  userId: string;
  date: string; // YYYY-MM-DD
  shift: string;
  clockIn: string;
  clockOut: string;
  breakStart: string;
  breakEnd: string;
  overtimeStart: string;
  status: string; // waiting | On Time | Terlambat | Rajin | Early In | Outside | Early Out | Late & Early Out | Lembur | <cuti/izin label>
  verificationPhoto: string;
  verificationLocation: string;
  verificationTimestamp: string;
  isBlocked?: boolean;
}

// ============ Journal ============
export interface Journal {
  id: string;
  userId: string;
  date: string;
  tasks: string;
  achievements: string;
  obstacles: string;
  plan: string;
  photo: string;
  updatedAt: string;
}

// ============ Leave (Cuti) ============
export interface Leave {
  id: string;
  userId: string;
  type: string;
  typeLabel: string;
  startDate: string;
  endDate: string;
  duration: string | number;
  reason: string;
  status: string; // pending | approved | rejected
  appliedAt: string;
}

// ============ Permission (Izin/Sakit) ============
export interface Permission {
  id: string;
  userId: string;
  type: string;
  typeLabel: string;
  date: string;
  duration: string | number;
  reason: string;
  status: string; // pending | approved | rejected
  hasAttachment: string | boolean;
  verificationPhoto: string;
  verificationLocation: string;
  verificationTimestamp: string;
  appliedAt: string;
}

// ============ Shift ============
export interface Shift {
  id: string;
  name: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  date: string; // YYYY-MM-DD or empty for default
}

// ============ Shift Schedule ============
export interface ShiftScheduleItem {
  userId: string;
  day: number;
  shift: string;
}

export type ShiftScheduleMap = Record<string, Record<string, string>>; // userId -> day -> shift

// ============ Settings ============
export interface Settings {
  company_name?: string;
  company_logo?: string;
  working_days?: string; // JSON string
  late_tolerance?: string;
  early_in_threshold?: string;
  diligent_threshold?: string;
  face_recognition?: string;
  location_tracking?: string;
  default_leave_balance?: string;
  outside_tolerance?: string;
  company_lat?: string;
  company_lng?: string;
  company_radius?: string;
  [key: string]: string | undefined;
}

export interface LocationSettings {
  lat: number;
  lng: number;
  radius: number;
}

// ============ Schedule (legacy monthly) ============
export interface ScheduleEntry {
  id: string;
  userId: string;
  date: string;
  shift: string;
}

// ============ Notification helpers ============
export interface NotificationItem {
  id: string;
  type: "leave" | "permission" | "journal" | "attendance";
  title: string;
  message: string;
  timestamp: string;
  status?: string;
}
