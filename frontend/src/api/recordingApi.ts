import axiosInstance from './axiosConfig';
import { PageResponse } from '../types';

export interface Recording {
  id: number;
  roomId?: string;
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
    durationSeconds?: number;
    onProgress?: (percent: number, loadedBytes: number, totalBytes: number) => void;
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
      headers: { 'Content-Type': undefined },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && data.onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          data.onProgress(percent, progressEvent.loaded, progressEvent.total);
        }
      }
    });
    return response.data;
  },
  deleteRecording: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/recordings/${id}`);
  },
  getRecordingStreamUrl: (id: number, directStreamUrl?: string): string => {
    const rawBase = axiosInstance.defaults.baseURL || '/api';
    let base = rawBase.replace(/\/$/, '');
    if (base.includes('dunglish-backend.onrender.com')) {
      base = base.replace('dunglish-backend.onrender.com', 'dunglish.onrender.com');
    }
    if (typeof window !== 'undefined' && (base === '/api' || base.startsWith('/api')) && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      base = 'https://dunglish.onrender.com/api';
    }

    if (directStreamUrl) {
      let url = directStreamUrl.trim();
      if (url.includes('dunglish-backend.onrender.com')) {
        url = url.replace('dunglish-backend.onrender.com', 'dunglish.onrender.com');
      }
      if (url.includes('localhost') || url.includes('127.0.0.1')) {
        return `${base}/recordings/stream/${id}`;
      }
      if (typeof window !== 'undefined' && window.location.protocol === 'https:' && url.startsWith('http://')) {
        url = url.replace('http://', 'https://');
      }
      if (url.startsWith('https://') || url.startsWith('http://')) {
        return url;
      }
      if (url.startsWith('/api')) {
        const host = base.replace(/\/api\/?$/, '');
        return `${host}${url}`;
      }
    }
    return `${base}/recordings/stream/${id}`;
  },
  getRecordingDownloadUrl: (id: number): string => {
    const rawBase = axiosInstance.defaults.baseURL || '/api';
    let base = rawBase.replace(/\/$/, '');
    if (base.includes('dunglish-backend.onrender.com')) {
      base = base.replace('dunglish-backend.onrender.com', 'dunglish.onrender.com');
    }
    if (typeof window !== 'undefined' && (base === '/api' || base.startsWith('/api')) && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      base = 'https://dunglish.onrender.com/api';
    }
    return `${base}/recordings/download/${id}`;
  }
};
