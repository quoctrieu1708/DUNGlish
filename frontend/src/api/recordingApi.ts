import axiosInstance from './axiosConfig';
import { PageResponse } from '../types';

export interface Recording {
  id: number;
  scheduleId: number;
  classroomId: number;
  title: string;
  description: string;
  originalFileName: string;
  durationSeconds: number;
  fileSize: number;
  createdAt: string;
}

export const recordingApi = {
  getRecordingsByClass: async (classId: number, params?: { page?: number; size?: number }): Promise<PageResponse<Recording>> => {
    const response = await axiosInstance.get(`/classes/${classId}/recordings`, { params });
    return response.data;
  },
  uploadRecording: async (data: { scheduleId: number; file: File; title: string; durationSeconds?: number }): Promise<Recording> => {
    const formData = new FormData();
    formData.append('scheduleId', data.scheduleId.toString());
    formData.append('file', data.file);
    formData.append('title', data.title);
    if (data.durationSeconds) {
      formData.append('durationSeconds', data.durationSeconds.toString());
    }
    const response = await axiosInstance.post('/recordings/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  deleteRecording: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/recordings/${id}`);
  },
  getRecordingStreamUrl: (id: number): string => {
    return `${axiosInstance.defaults.baseURL}/recordings/stream/${id}`;
  }
};
