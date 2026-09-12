import axiosInstance from './axiosConfig';
import { LoginRequest, AuthResponse, User } from '../types';

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await axiosInstance.post('/auth/login', data);
    return response.data;
  },
  getMe: async (): Promise<User> => {
    const response = await axiosInstance.get('/auth/me');
    return response.data;
  }
};
