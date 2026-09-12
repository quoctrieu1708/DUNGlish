import axiosInstance from './axiosConfig';

export interface AttendanceRecord {
  id: number;
  scheduleId: number;
  student: {
    id: number;
    fullName: string;
    email: string;
    username: string;
  };
  joinTime: string;
  leaveTime?: string;
  durationMinutes: number;
  status: 'PRESENT' | 'LATE' | 'ABSENT';
}

export const attendanceApi = {
  joinRoom: async (params: { scheduleId?: number; roomId?: string } | number): Promise<void> => {
    const p = typeof params === 'number' ? { scheduleId: params } : params;
    await axiosInstance.post('/attendance/join', null, { params: p });
  },
  leaveRoom: async (params: { scheduleId?: number; roomId?: string } | number): Promise<void> => {
    const p = typeof params === 'number' ? { scheduleId: params } : params;
    await axiosInstance.post('/attendance/leave', null, { params: p });
  },
  getScheduleAttendance: async (scheduleId: number): Promise<AttendanceRecord[]> => {
    const response = await axiosInstance.get(`/attendance/schedule/${scheduleId}`);
    return response.data;
  }
};
