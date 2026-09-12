import axiosInstance from './axiosConfig';
import { PageResponse, Exam, Question, Submission, Answer, CreateExamRequest, UpdateExamRequest, SubmitAnswerRequest, GradeSubmissionRequest } from '../types';

export const examApi = {
  createExam: async (data: CreateExamRequest): Promise<Exam> => {
    const response = await axiosInstance.post('/exams', data);
    return response.data;
  },
  getExamsByClass: async (classId: number, params?: { page?: number; size?: number }): Promise<PageResponse<Exam>> => {
    const response = await axiosInstance.get(`/classes/${classId}/exams`, { params });
    return response.data;
  },
  getExamById: async (id: number): Promise<Exam> => {
    const response = await axiosInstance.get(`/exams/${id}`);
    return response.data;
  },
  updateExam: async (id: number, data: UpdateExamRequest): Promise<Exam> => {
    const response = await axiosInstance.put(`/exams/${id}`, data);
    return response.data;
  },
  deleteExam: async (id: number): Promise<void> => {
    await axiosInstance.delete(`/exams/${id}`);
  },
  publishExam: async (id: number): Promise<void> => {
    await axiosInstance.put(`/exams/${id}/publish`);
  },
  closeExam: async (id: number): Promise<void> => {
    await axiosInstance.put(`/exams/${id}/close`);
  },
  getQuestions: async (examId: number): Promise<Question[]> => {
    const response = await axiosInstance.get(`/exams/${examId}/questions`);
    return response.data;
  },
  
  // Submissions (can also be exported via submissionApi)
  startExam: async (examId: number): Promise<Submission> => {
    const response = await axiosInstance.post(`/exams/${examId}/start`);
    return response.data;
  },
  submitAnswer: async (submissionId: number, data: SubmitAnswerRequest): Promise<Answer> => {
    const response = await axiosInstance.post(`/submissions/${submissionId}/answer`, data);
    return response.data;
  },
  submitExam: async (submissionId: number): Promise<Submission> => {
    const response = await axiosInstance.post(`/submissions/${submissionId}/submit`);
    return response.data;
  },
  getSubmission: async (id: number): Promise<Submission> => {
    const response = await axiosInstance.get(`/submissions/${id}`);
    return response.data;
  },
  getExamSubmissions: async (examId: number, params?: { page?: number; size?: number }): Promise<PageResponse<Submission>> => {
    const response = await axiosInstance.get(`/exams/${examId}/submissions`, { params });
    return response.data;
  },
  getMySubmissions: async (params?: { page?: number; size?: number }): Promise<PageResponse<Submission>> => {
    const response = await axiosInstance.get(`/students/my/submissions`, { params });
    return response.data;
  },
  gradeSubmission: async (submissionId: number, data: GradeSubmissionRequest): Promise<void> => {
    await axiosInstance.put(`/submissions/${submissionId}/grade`, data);
  }
};
