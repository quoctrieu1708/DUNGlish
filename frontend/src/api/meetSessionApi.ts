import axiosInstance from './axiosConfig';

export interface MeetSession {
  id: number;
  roomId: string;
  classroomId?: number;
  classroomName?: string;
  scheduleId?: number;
  lessonTitle?: string;
  teacherId?: number;
  teacherName?: string;
  title: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
  participantCount?: number;
  notes?: string;
  recordingId?: number;
  recordingStreamUrl?: string;
  createdAt: string;
  attendances?: Array<{
    id: number;
    scheduleId?: number;
    roomId?: string;
    studentId: number;
    studentName: string;
    joinedAt: string;
    leftAt?: string;
    durationMinutes: number;
    status: 'PRESENT' | 'LATE' | 'ABSENT';
  }>;
  chatMessages?: Array<{
    id: number;
    roomId: string;
    senderId: number;
    senderName: string;
    content: string;
    sentAt: string;
  }>;
}

export interface SaveMeetSessionRequest {
  roomId: string;
  classroomId?: number;
  scheduleId?: number;
  title?: string;
  startedAt?: string;
  endedAt?: string;
  durationSeconds?: number;
  participantCount?: number;
  notes?: string;
}

export const meetSessionApi = {
  saveSession: async (data: SaveMeetSessionRequest): Promise<MeetSession> => {
    const res = await axiosInstance.post('/meet-sessions', data);
    return res.data;
  },

  getTeacherSessions: async (): Promise<MeetSession[]> => {
    const res = await axiosInstance.get('/meet-sessions');
    return res.data;
  },

  getClassSessions: async (classId: number): Promise<MeetSession[]> => {
    const res = await axiosInstance.get(`/classes/${classId}/meet-sessions`);
    return res.data;
  },

  getSessionDetail: async (id: number): Promise<MeetSession> => {
    const res = await axiosInstance.get(`/meet-sessions/${id}`);
    return res.data;
  },

  updateNotes: async (id: number, notes: string): Promise<MeetSession> => {
    const res = await axiosInstance.put(`/meet-sessions/${id}/notes`, { notes });
    return res.data;
  }
};
