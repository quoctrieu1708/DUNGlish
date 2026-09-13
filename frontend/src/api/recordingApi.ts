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
  getAllRecordings: async (params?: { page?: number; size?: number }): Promise<PageResponse<Recording>> => {
    const response = await axiosInstance.get('/recordings', { params });
    return response.data;
  },
  getRecordingsByClass: async (classId: number, params?: { page?: number; size?: number }): Promise<PageResponse<Recording>> => {
    const response = await axiosInstance.get(`/classes/${classId}/recordings`, { params });
    return response.data;
  },
  uploadRecording: async (data: { 
    scheduleId?: number; 
    classroomId?: number; 
    roomId?: string; 
    file: File; 
    title?: string; 
    durationSeconds?: number 
  }): Promise<Recording> => {
    const formData = new FormData();
    if (data.scheduleId) formData.append('scheduleId', data.scheduleId.toString());
    if (data.classroomId) formData.append('classroomId', data.classroomId.toString());
    if (data.roomId) formData.append('roomId', data.roomId);
    formData.append('file', data.file);
    if (data.title) formData.append('title', data.title);
    if (data.durationSeconds !== undefined) {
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
