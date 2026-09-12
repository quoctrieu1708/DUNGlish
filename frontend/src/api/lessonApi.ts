import axiosInstance from './axiosConfig';
import { PageResponse, Lesson, Schedule, Material, CreateLessonRequest, UpdateLessonRequest, CreateScheduleRequest, UpdateScheduleRequest } from '../types';

export const lessonApi = {
  getLessons: async (classId: number, params?: { page?: number; size?: number }): Promise<PageResponse<Lesson>> => {
    const response = await axiosInstance.get(`/classes/${classId}/lessons`, { params });
    return response.data;
  },
  getLessonById: async (id: number): Promise<Lesson> => {
    const response = await axiosInstance.get(`/lessons/${id}`);
    return response.data;
  },
  createLesson: async (classId: number, data: CreateLessonRequest): Promise<Lesson> => {
    const response = await axiosInstance.post(`/classes/${classId}/lessons`, data);
    return response.data;
  },
  updateLesson: async (id: number, data: UpdateLessonRequest): Promise<Lesson> => {
    const response = await axiosInstance.put(`/lessons/${id}`, data);
    return response.data;
  },
  deleteLesson: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/lessons/${id}`);
  },
  
  // Schedules
  createSchedule: async (data: CreateScheduleRequest): Promise<Schedule> => {
    const response = await axiosInstance.post(`/lessons/${data.lessonId}/schedule`, data);
    return response.data;
  },
  updateSchedule: async (id: number, data: UpdateScheduleRequest): Promise<Schedule> => {
    const response = await axiosInstance.put(`/schedules/${id}`, data);
    return response.data;
  },
  getClassSchedules: async (classId: number): Promise<Schedule[]> => {
    const response = await axiosInstance.get(`/classes/${classId}/schedules`);
    return response.data;
  },
  getUpcomingSchedules: async (): Promise<Schedule[]> => {
    const response = await axiosInstance.get('/schedules/upcoming');
    return response.data;
  },

  // Materials
  uploadMaterial: async (lessonId: number, file: File): Promise<Material> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post(`/lessons/${lessonId}/materials`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  deleteMaterial: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/materials/${id}`);
  },
  getMaterialDownloadUrl: (id: number): string => {
    return `${axiosInstance.defaults.baseURL}/materials/${id}/download`;
  }
};
