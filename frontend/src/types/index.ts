export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface User { id: number; username: string; email: string; fullName: string; phone?: string; role: Role; avatarPath?: string; enabled: boolean; createdAt: string; }
export interface AuthResponse { token: string; tokenType: string; user: User; }
export interface LoginRequest { username: string; password: string; }
export interface CreateUserRequest { username: string; email: string; password: string; fullName: string; phone?: string; role: Role; }
export interface UpdateUserRequest { email?: string; fullName?: string; phone?: string; enabled?: boolean; }
export interface PageResponse<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; }
export interface ApiError { status: number; message: string; timestamp: string; }

export type ClassStatus = 'ACTIVE' | 'ARCHIVED';
export type EnrollmentStatus = 'ACTIVE' | 'DROPPED';
export interface Classroom { id: number; name: string; description?: string; code: string; teacher: User; status: ClassStatus; maxStudents: number; studentCount: number; createdAt: string; }
export interface Enrollment { id: number; student: User; enrolledAt: string; status: EnrollmentStatus; }
export interface CreateClassRequest { name: string; description?: string; teacherId: number; maxStudents?: number; }
export interface UpdateClassRequest { name?: string; description?: string; teacherId?: number; maxStudents?: number; status?: ClassStatus; }

export type LessonStatus = 'DRAFT' | 'PUBLISHED';
export type ScheduleStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';

export interface Lesson { id: number; classroomId: number; title: string; description?: string; content?: string; orderIndex: number; status: LessonStatus; materials: Material[]; schedules: Schedule[]; createdAt: string; }
export interface Schedule { id: number; lessonId: number; lessonTitle: string; classroomId: number; classroomName: string; startTime: string; endTime: string; status: ScheduleStatus; meetingRoomId: string; }
export interface Material { id: number; lessonId: number; originalName: string; contentType: string; fileSize: number; uploadedAt: string; downloadUrl: string; }

export interface CreateLessonRequest { title: string; description?: string; content?: string; orderIndex?: number; }
export interface UpdateLessonRequest { title?: string; description?: string; content?: string; orderIndex?: number; status?: LessonStatus; }
export interface CreateScheduleRequest { lessonId: number; startTime: string; endTime: string; }
export interface UpdateScheduleRequest { startTime?: string; endTime?: string; status?: ScheduleStatus; }

export type QuestionType = 'MULTIPLE_CHOICE' | 'ESSAY' | 'FILL_IN_BLANK' | 'MATCHING' | 'ORDERING' | 'LISTENING';
export type ExamStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type SubmissionStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED';

export interface Exam {
  id: number; classroomId: number; classroomName: string; lessonId?: number;
  title: string; description?: string; durationMinutes: number;
  startTime: string; endTime: string; status: ExamStatus;
  totalPoints: number; shuffleQuestions: boolean;
  questionCount: number; submissionCount: number; createdAt: string;
}

export interface Question {
  id: number; content: string; type: QuestionType; points: number; orderIndex: number;
  correctAnswer?: string; audioFilePath?: string;
  options: QuestionOption[]; matchingPairs: MatchingPair[]; orderingItems: OrderingItem[];
}

export interface QuestionOption { id: number; content: string; isCorrect?: boolean; orderIndex: number; }
export interface MatchingPair { id: number; leftItem: string; rightItem: string; }
export interface OrderingItem { id: number; content: string; correctPosition?: number; }

export interface Submission {
  id: number; examId: number; examTitle: string; student: User;
  startedAt: string; submittedAt?: string; totalScore?: number; maxScore: number;
  status: SubmissionStatus; teacherFeedback?: string; answers: Answer[];
}

export interface Answer {
  id: number; questionId: number; questionContent: string; questionType: QuestionType;
  answerText?: string; selectedOptionId?: number; selectedOptionContent?: string;
  matchingAnswerJson?: string; orderingAnswerJson?: string;
  score?: number; maxScore: number; feedback?: string; isAutoGraded: boolean;
  correctAnswer?: string;
}

export interface CreateExamRequest {
  title: string; description?: string; classroomId: number; lessonId?: number;
  durationMinutes: number; startTime: string; endTime: string;
  totalPoints: number; shuffleQuestions: boolean;
  questions: CreateQuestionRequest[];
}

export interface CreateQuestionRequest {
  content: string; type: QuestionType; points: number; orderIndex: number;
  correctAnswer?: string;
  audioFilePath?: string;
  options?: { content: string; isCorrect: boolean; orderIndex: number; }[];
  matchingPairs?: { leftItem: string; rightItem: string; }[];
  orderingItems?: { content: string; correctPosition: number; }[];
}

export interface UpdateExamRequest { title?: string; description?: string; durationMinutes?: number; startTime?: string; endTime?: string; status?: ExamStatus; shuffleQuestions?: boolean; }
export interface SubmitAnswerRequest { questionId: number; answerText?: string; selectedOptionId?: number; matchingAnswerJson?: string; orderingAnswerJson?: string; }
export interface GradeAnswerRequest { answerId: number; score: number; feedback?: string; }
export interface GradeSubmissionRequest { answers: GradeAnswerRequest[]; teacherFeedback?: string; }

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
  recordedAt?: string;
  createdAt: string;
  streamUrl?: string;
}

export type { MeetSession, SaveMeetSessionRequest } from '../api/meetSessionApi';
