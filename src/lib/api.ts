import type {
  ApiResponse,
  Attendance,
  Employee,
  Journal,
  Leave,
  LocationSettings,
  Permission,
  ScheduleEntry,
  Settings,
  Shift,
  ShiftScheduleMap,
  User,
} from "./types";

/**
 * API client that talks to our Next.js proxy (/api/portal),
 * which forwards requests to the Google Apps Script backend.
 */

async function callApi<T>(payload: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/portal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json: ApiResponse<T> = await res.json().catch(() => ({
    success: false,
    error: "Network error or invalid JSON",
  }));

  if (!json.success) {
    throw new Error(json.error || "Request failed");
  }
  return json.data as T;
}

// ============ Auth ============
export const api = {
  login: (email: string, password: string) =>
    callApi<User>({ action: "login", email, password }),

  changePassword: (userId: string, oldPassword: string, newPassword: string) =>
    callApi<{ message: string }>({
      action: "changePassword",
      userId,
      oldPassword,
      newPassword,
    }),

  getEmployeeProfile: (userId: string) =>
    callApi<Partial<Employee> & { id: string }>({
      action: "getEmployeeProfile",
      userId,
    }),

  updateEmployeeEmail: (userId: string, newEmail: string, password: string) =>
    callApi<{ message: string }>({
      action: "updateEmployeeEmail",
      userId,
      newEmail,
      password,
    }),

  updateEmployeeLeaveBalance: (userId: string, leaveBalance: number) =>
    callApi<{ message: string }>({
      action: "updateEmployeeLeaveBalance",
      userId,
      leaveBalance,
    }),

  // ============ Attendance ============
  getAttendance: (userId: string) =>
    callApi<Attendance[]>({ action: "getAttendance", userId }),

  getTodayAttendance: (userId: string, date?: string) =>
    callApi<Attendance>({ action: "getTodayAttendance", userId, date }),

  saveAttendance: (data: Partial<Attendance> & { userId: string; date: string }) =>
    callApi<Attendance>({ action: "saveAttendance", ...data }),

  getAllAttendance: () => callApi<Attendance[]>({ action: "getAllAttendance" }),

  // ============ Journal ============
  getJournals: (userId: string) => callApi<Journal[]>({ action: "getJournals", userId }),

  saveJournal: (data: Partial<Journal> & { userId: string; date: string }) =>
    callApi<Journal>({ action: "saveJournal", ...data }),

  getAllJournals: () => callApi<Journal[]>({ action: "getAllJournals" }),

  deleteJournal: (id: string) => callApi<{ id: string }>({ action: "deleteJournal", id }),

  // ============ Leave ============
  getLeaves: (userId: string) => callApi<Leave[]>({ action: "getLeaves", userId }),

  submitLeave: (data: Partial<Leave> & { userId: string; type: string; startDate: string; endDate: string }) =>
    callApi<Leave>({ action: "submitLeave", ...data }),

  approveLeave: (id: string) => callApi<Leave>({ action: "approveLeave", id }),

  rejectLeave: (id: string) => callApi<Leave>({ action: "rejectLeave", id }),

  getAllLeaves: () => callApi<Leave[]>({ action: "getAllLeaves" }),

  deleteLeave: (id: string) => callApi<{ id: string }>({ action: "deleteLeave", id }),

  // ============ Permission (Izin) ============
  getIzin: (userId: string) => callApi<Permission[]>({ action: "getIzin", userId }),

  submitIzin: (data: Partial<Permission> & { userId: string; type: string; date: string }) =>
    callApi<Permission>({ action: "submitIzin", ...data }),

  approveIzin: (id: string) => callApi<Permission>({ action: "approveIzin", id }),

  rejectIzin: (id: string) => callApi<Permission>({ action: "rejectIzin", id }),

  getAllIzin: () => callApi<Permission[]>({ action: "getAllIzin" }),

  deleteIzin: (id: string) => callApi<{ id: string }>({ action: "deleteIzin", id }),

  // ============ Employees ============
  getEmployees: () => callApi<Employee[]>({ action: "getEmployees" }),

  addEmployee: (data: Partial<Employee> & { name: string; email: string; password: string }) =>
    callApi<Employee>({ action: "addEmployee", ...data }),

  updateEmployee: (id: string, data: Partial<Employee>) =>
    callApi<Employee>({ action: "updateEmployee", id, ...data }),

  deleteEmployee: (id: string) => callApi<{ id: string }>({ action: "deleteEmployee", id }),

  // ============ Settings ============
  getSettings: () => callApi<Settings>({ action: "getSettings" }),

  saveSetting: (key: string, value: string) =>
    callApi<{ key: string; value: string }>({ action: "saveSetting", key, value }),

  getLocationSettings: () => callApi<LocationSettings>({ action: "getLocationSettings" }),

  saveLocationSettings: (lat: number, lng: number, radius: number) =>
    callApi<{ message: string }>({
      action: "saveLocationSettings",
      lat,
      lng,
      radius,
    }),

  // ============ Shifts ============
  getShifts: () => callApi<Shift[]>({ action: "getShifts" }),

  addShift: (data: Partial<Shift> & { name: string }) =>
    callApi<Shift>({ action: "addShift", ...data }),

  updateShift: (id: string, data: Partial<Shift>) =>
    callApi<Shift>({ action: "updateShift", id, ...data }),

  deleteShift: (id: string) => callApi<{ id: string }>({ action: "deleteShift", id }),

  // ============ Schedule ============
  getSchedule: (month: string, year: string) =>
    callApi<ScheduleEntry[]>({ action: "getSchedule", month, year }),

  saveSchedule: (data: { month: string; year: string; schedule: unknown }) =>
    callApi<{ message: string }>({ action: "saveSchedule", ...data }),

  getShiftScheduleForMonth: (yearMonth: string) =>
    callApi<ShiftScheduleMap>({ action: "getShiftScheduleForMonth", yearMonth }),

  saveShiftScheduleBulk: (yearMonth: string, schedule: unknown) =>
    callApi<{ message: string }>({
      action: "saveShiftScheduleBulk",
      yearMonth,
      schedule,
    }),

  saveShiftScheduleItem: (userId: string, date: string, shift: string) =>
    callApi<{ message: string }>({
      action: "saveShiftScheduleItem",
      userId,
      date,
      shift,
    }),

  getApprovedLeavesForMonth: (yearMonth: string) =>
    callApi<unknown>({ action: "getApprovedLeavesForMonth", yearMonth }),

  // ============ Notifications ============
  updateReadNotifs: (userId: string, readNotifs: string, role: string) =>
    callApi<{ message: string }>({
      action: "updateReadNotifs",
      userId,
      readNotifs,
      role,
    }),

  // ============ Avatar ============
  updateAvatar: (userId: string, avatar: string, role: string) =>
    callApi<{ avatar: string }>({
      action: "updateAvatar",
      userId,
      avatar,
      role,
    }),
};
