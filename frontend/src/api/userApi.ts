import axiosInstance from './axiosConfig';
import { PageResponse, User, CreateUserRequest, UpdateUserRequest } from '../types';

export const userApi = {
  getUsers: async (params: { page: number; size: number; role?: string; search?: string }): Promise<PageResponse<User>> => {
    const response = await axiosInstance.get('/users', { params });
    return response.data;
  },
  getUserById: async (id: number): Promise<User> => {
    const response = await axiosInstance.get(`/users/${id}`);
    return response.data;
  },
  createUser: async (data: CreateUserRequest): Promise<User> => {
    const response = await axiosInstance.post('/users', data);
    return response.data;
  },
  updateUser: async (id: number, data: UpdateUserRequest): Promise<User> => {
    const response = await axiosInstance.put(`/users/${id}`, data);
    return response.data;
  },
  deleteUser: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/users/${id}`);
  },
  getUserCounts: async (): Promise<{ admin: number; teacher: number; student: number }> => {
    const response = await axiosInstance.get('/users/counts');
    return response.data;
  }
};
