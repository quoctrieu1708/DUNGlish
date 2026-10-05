import axiosInstance from './axiosConfig';
import { PageResponse } from '../types';

export interface Recording {
  id: number;
  scheduleId?: number;
  classroomId?: number;
  classroomName?: string;
  lessonTitle?: string;
  title: string;
  description?: string;
  originalFileName?: string;
  fileName?: string;
  durationSeconds?: number;
  fileSize?: number;
  createdAt: string;
  recordedAt?: string;
  streamUrl?: string;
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
  getRecordingStreamUrl: (id: number, directStreamUrl?: string): string => {
    if (directStreamUrl) {
      if (typeof window !== 'undefined' && window.location.protocol === 'https:' && directStreamUrl.startsWith('http://')) {
        return directStreamUrl.replace('http://', 'https://');
      }
      if (directStreamUrl.startsWith('http://') || directStreamUrl.startsWith('https://')) {
        return directStreamUrl;
      }
    }
    const base = axiosInstance.defaults.baseURL || '/api';
    const cleanBase = base.replace(/\/$/, '');
    return `${cleanBase}/recordings/stream/${id}`;
  },
  getRecordingDownloadUrl: (id: number): string => {
    const base = axiosInstance.defaults.baseURL || '/api';
    const cleanBase = base.replace(/\/$/, '');
    return `${cleanBase}/recordings/download/${id}`;
  }
};
