import axiosInstance from './axiosConfig';
import { PageResponse, Classroom, Enrollment, CreateClassRequest, UpdateClassRequest } from '../types';

export const classApi = {
  getClasses: async (params: { page?: number; size?: number; search?: string; status?: string }): Promise<PageResponse<Classroom>> => {
    const response = await axiosInstance.get('/classes', { params });
    return response.data;
  },
  getClassById: async (id: number): Promise<Classroom> => {
    const response = await axiosInstance.get(`/classes/${id}`);
    return response.data;
  },
  createClass: async (data: CreateClassRequest): Promise<Classroom> => {
    const response = await axiosInstance.post('/classes', data);
    return response.data;
  },
  updateClass: async (id: number, data: UpdateClassRequest): Promise<Classroom> => {
    const response = await axiosInstance.put(`/classes/${id}`, data);
    return response.data;
  },
  deleteClass: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/classes/${id}`);
  },
  enrollStudents: async (classId: number, studentIds: number[]): Promise<void> => {
    await axiosInstance.post(`/classes/${classId}/enroll`, { studentIds });
  },
  removeStudent: async (classId: number, studentId: number): Promise<void> => {
    await axiosInstance.delete(`/classes/${classId}/enroll/${studentId}`);
  },
  getClassStudents: async (classId: number, params: { page?: number; size?: number }): Promise<PageResponse<Enrollment>> => {
    const response = await axiosInstance.get(`/classes/${classId}/students`, { params });
    return response.data;
  },
  getMyClasses: async (): Promise<Classroom[]> => {
    const response = await axiosInstance.get('/classes', { params: { size: 100 } });
    return response.data?.content || [];
  },
  getStudentClasses: async (): Promise<Classroom[]> => {
    const response = await axiosInstance.get('/classes', { params: { size: 100 } });
    return response.data?.content || [];
  }
};
