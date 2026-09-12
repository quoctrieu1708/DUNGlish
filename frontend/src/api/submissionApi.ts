import { examApi } from './examApi';

export const submissionApi = {
  startExam: examApi.startExam,
  submitAnswer: examApi.submitAnswer,
  submitExam: examApi.submitExam,
  getSubmission: examApi.getSubmission,
  getExamSubmissions: examApi.getExamSubmissions,
  getMySubmissions: examApi.getMySubmissions,
  gradeSubmission: examApi.gradeSubmission
};
