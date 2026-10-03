import axiosInstance from './axiosConfig';
import { User } from '../types';

export interface UpdateProfileData {
  fullName: string;
  email?: string;
  phone?: string;
  avatarPath?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export const profileApi = {
  updateProfile: async (data: UpdateProfileData): Promise<User> => {
    const response = await axiosInstance.put('/auth/profile', data);
    return response.data;
  },

  changePassword: async (data: ChangePasswordData): Promise<{ message: string }> => {
    const response = await axiosInstance.put('/auth/change-password', data);
    return response.data;
  }
};
