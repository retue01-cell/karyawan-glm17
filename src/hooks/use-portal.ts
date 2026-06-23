"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Attendance,
  Employee,
  Journal,
  Leave,
  LocationSettings,
  Permission,
  Settings,
  Shift,
  ShiftScheduleMap,
  User,
} from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

// ============ Auth ============
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      api.login(email, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({
      userId,
      oldPassword,
      newPassword,
    }: {
      userId: string;
      oldPassword: string;
      newPassword: string;
    }) => api.changePassword(userId, oldPassword, newPassword),
  });
}

// ============ Attendance ============
export function useAttendance(userId: string | undefined) {
  return useQuery({
    queryKey: ["portal", "attendance", userId],
    queryFn: () => api.getAttendance(userId!),
    enabled: !!userId,
  });
}

export function useTodayAttendance(userId: string | undefined, date?: string) {
  return useQuery({
    queryKey: ["portal", "today-attendance", userId, date],
    queryFn: () => api.getTodayAttendance(userId!, date),
    enabled: !!userId,
    refetchInterval: 60 * 1000,
  });
}

export function useSaveAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.saveAttendance,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["portal", "attendance", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["portal", "today-attendance", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-attendance"] });
    },
  });
}

export function useAllAttendance(options?: UseQueryOptions<Attendance[]>) {
  return useQuery({
    queryKey: ["portal", "all-attendance"],
    queryFn: api.getAllAttendance,
    ...options,
  });
}

// ============ Journal ============
export function useJournals(userId: string | undefined) {
  return useQuery({
    queryKey: ["portal", "journals", userId],
    queryFn: () => api.getJournals(userId!),
    enabled: !!userId,
  });
}

export function useAllJournals() {
  return useQuery({
    queryKey: ["portal", "all-journals"],
    queryFn: api.getAllJournals,
  });
}

export function useSaveJournal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.saveJournal,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["portal", "journals", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-journals"] });
    },
  });
}

export function useDeleteJournal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteJournal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-journals"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "journals"] });
    },
  });
}

// ============ Leave ============
export function useLeaves(userId: string | undefined) {
  return useQuery({
    queryKey: ["portal", "leaves", userId],
    queryFn: () => api.getLeaves(userId!),
    enabled: !!userId,
  });
}

export function useAllLeaves() {
  return useQuery({
    queryKey: ["portal", "all-leaves"],
    queryFn: api.getAllLeaves,
  });
}

export function useSubmitLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.submitLeave,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["portal", "leaves", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-leaves"] });
    },
  });
}

export function useApproveLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.approveLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "leaves"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-attendance"] });
    },
  });
}

export function useRejectLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.rejectLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "leaves"] });
    },
  });
}

export function useDeleteLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-leaves"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "leaves"] });
    },
  });
}

// ============ Permission (Izin) ============
export function useIzin(userId: string | undefined) {
  return useQuery({
    queryKey: ["portal", "izin", userId],
    queryFn: () => api.getIzin(userId!),
    enabled: !!userId,
  });
}

export function useAllIzin() {
  return useQuery({
    queryKey: ["portal", "all-izin"],
    queryFn: api.getAllIzin,
  });
}

export function useSubmitIzin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.submitIzin,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["portal", "izin", variables.userId] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-izin"] });
    },
  });
}

export function useApproveIzin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.approveIzin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-izin"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "izin"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "all-attendance"] });
    },
  });
}

export function useRejectIzin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.rejectIzin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-izin"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "izin"] });
    },
  });
}

export function useDeleteIzin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteIzin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "all-izin"] });
      queryClient.invalidateQueries({ queryKey: ["portal", "izin"] });
    },
  });
}

// ============ Employees ============
export function useEmployees() {
  return useQuery({
    queryKey: ["portal", "employees"],
    queryFn: api.getEmployees,
  });
}

export function useAddEmployee() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: api.addEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "employees"] });
      toast({ title: "Berhasil", description: "Karyawan baru ditambahkan." });
    },
    onError: (e: Error) => {
      toast({ title: "Gagal", description: e.message, variant: "destructive" });
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Employee> }) =>
      api.updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "employees"] });
      toast({ title: "Berhasil", description: "Data karyawan diperbarui." });
    },
    onError: (e: Error) => {
      toast({ title: "Gagal", description: e.message, variant: "destructive" });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: api.deleteEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "employees"] });
      toast({ title: "Berhasil", description: "Karyawan dihapus." });
    },
    onError: (e: Error) => {
      toast({ title: "Gagal", description: e.message, variant: "destructive" });
    },
  });
}

export function useUpdateLeaveBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, leaveBalance }: { userId: string; leaveBalance: number }) =>
      api.updateEmployeeLeaveBalance(userId, leaveBalance),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "employees"] });
    },
  });
}

// ============ Settings ============
export function useSettings() {
  return useQuery({
    queryKey: ["portal", "settings"],
    queryFn: api.getSettings,
    staleTime: 60 * 1000,
  });
}

export function useSaveSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      api.saveSetting(key, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "settings"] });
    },
  });
}

export function useLocationSettings() {
  return useQuery({
    queryKey: ["portal", "location-settings"],
    queryFn: api.getLocationSettings,
  });
}

export function useSaveLocationSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ lat, lng, radius }: { lat: number; lng: number; radius: number }) =>
      api.saveLocationSettings(lat, lng, radius),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "location-settings"] });
    },
  });
}

// ============ Shifts ============
export function useShifts() {
  return useQuery({
    queryKey: ["portal", "shifts"],
    queryFn: api.getShifts,
  });
}

export function useAddShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.addShift,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["portal", "shifts"] }),
  });
}

export function useUpdateShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Shift> }) =>
      api.updateShift(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["portal", "shifts"] }),
  });
}

export function useDeleteShift() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.deleteShift,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["portal", "shifts"] }),
  });
}

// ============ Schedule ============
export function useShiftScheduleForMonth(yearMonth: string) {
  return useQuery({
    queryKey: ["portal", "shift-schedule", yearMonth],
    queryFn: () => api.getShiftScheduleForMonth(yearMonth),
    enabled: !!yearMonth,
  });
}

export function useSaveShiftScheduleItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, date, shift }: { userId: string; date: string; shift: string }) =>
      api.saveShiftScheduleItem(userId, date, shift),
    onSuccess: (_data, variables) => {
      const ym = variables.date.slice(0, 7);
      queryClient.invalidateQueries({ queryKey: ["portal", "shift-schedule", ym] });
    },
  });
}

export function useSaveShiftScheduleBulk() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      yearMonth,
      schedule,
    }: {
      yearMonth: string;
      schedule: ShiftScheduleMap;
    }) => api.saveShiftScheduleBulk(yearMonth, schedule),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["portal", "shift-schedule", variables.yearMonth] });
    },
  });
}

export function useApprovedLeavesForMonth(yearMonth: string) {
  return useQuery({
    queryKey: ["portal", "approved-leaves", yearMonth],
    queryFn: () => api.getApprovedLeavesForMonth(yearMonth),
    enabled: !!yearMonth,
  });
}

// ============ Profile ============
export function useEmployeeProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["portal", "profile", userId],
    queryFn: () => api.getEmployeeProfile(userId!),
    enabled: !!userId,
  });
}

export function useUpdateEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, newEmail, password }: { userId: string; newEmail: string; password: string }) =>
      api.updateEmployeeEmail(userId, newEmail, password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal", "profile"] });
    },
  });
}

// ============ Notifications ============
export function useUpdateReadNotifs() {
  return useMutation({
    mutationFn: ({
      userId,
      readNotifs,
      role,
    }: {
      userId: string;
      readNotifs: string;
      role: string;
    }) => api.updateReadNotifs(userId, readNotifs, role),
  });
}

// ============ Avatar ============
export function useUpdateAvatar() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: ({ userId, avatar, role }: { userId: string; avatar: string; role: string }) =>
      api.updateAvatar(userId, avatar, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal"] });
      toast({ title: "Berhasil", description: "Foto profil diperbarui." });
    },
    onError: (e: Error) => {
      toast({ title: "Gagal", description: e.message, variant: "destructive" });
    },
  });
}

// re-export for convenience
export type { User };
