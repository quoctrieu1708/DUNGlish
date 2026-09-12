package com.etm.service;

import com.etm.dto.request.CreateExamRequest;
import com.etm.dto.request.CreateQuestionRequest;
import com.etm.dto.request.SubmitAnswerRequest;
import com.etm.dto.response.AnswerResponse;
import com.etm.dto.response.ExamResponse;
import com.etm.dto.response.SubmissionResponse;
import com.etm.model.*;
import com.etm.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExamServiceTest {

    @Mock
    private ExamRepository examRepository;
    @Mock
    private ClassroomRepository classroomRepository;
    @Mock
    private QuestionRepository questionRepository;
    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AnswerRepository answerRepository;
    @Mock
    private QuestionOptionRepository optionRepository;
    @Mock
    private GradingService gradingService;

    @InjectMocks
    private ExamService examService;

    @Test
    void testCreateExam() {
        CreateExamRequest req = new CreateExamRequest();
        req.setTitle("Midterm");
        req.setClassroomId(1L);

        CreateQuestionRequest q = new CreateQuestionRequest();
        q.setContent("Q1");
        q.setType(QuestionType.ESSAY);
        req.setQuestions(Collections.singletonList(q));

        Classroom classroom = Classroom.builder().id(1L).build();
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(classroom));

        Exam exam = Exam.builder().id(1L).title("Midterm").classroom(classroom).build();
        when(examRepository.save(any(Exam.class))).thenReturn(exam);

        ExamResponse res = examService.createExam(req);
        assertEquals("Midterm", res.getTitle());
        verify(questionRepository, times(1)).save(any(Question.class));
    }

    @Test
    void testStartExamSuccess() {
        Exam exam = Exam.builder().id(1L).status(ExamStatus.PUBLISHED).build();
        User student = User.builder().id(2L).build();

        when(examRepository.findById(1L)).thenReturn(Optional.of(exam));
        when(submissionRepository.existsByExamIdAndStudentIdAndStatusNot(1L, 2L, SubmissionStatus.GRADED)).thenReturn(false);
        when(userRepository.findById(2L)).thenReturn(Optional.of(student));
        
        Submission sub = Submission.builder().id(1L).exam(exam).student(student).status(SubmissionStatus.IN_PROGRESS).build();
        when(submissionRepository.save(any())).thenReturn(sub);

        SubmissionResponse res = examService.startExam(1L, 2L);
        assertEquals(SubmissionStatus.IN_PROGRESS, res.getStatus());
    }

    @Test
    void testStartExamNotPublished() {
        Exam exam = Exam.builder().id(1L).status(ExamStatus.DRAFT).build();
        when(examRepository.findById(1L)).thenReturn(Optional.of(exam));

        assertThrows(IllegalStateException.class, () -> examService.startExam(1L, 2L));
    }

    @Test
    void testSubmitAnswer() {
        Submission sub = Submission.builder().id(1L).status(SubmissionStatus.IN_PROGRESS).build();
        Question q = Question.builder().id(2L).type(QuestionType.ESSAY).points(BigDecimal.TEN).build();

        when(submissionRepository.findById(1L)).thenReturn(Optional.of(sub));
        when(questionRepository.findById(2L)).thenReturn(Optional.of(q));
        when(answerRepository.findBySubmissionIdAndQuestionId(1L, 2L)).thenReturn(Optional.empty());
        
        Answer savedAns = Answer.builder().id(3L).question(q).submission(sub).answerText("My answer").build();
        when(answerRepository.save(any())).thenReturn(savedAns);

        SubmitAnswerRequest req = new SubmitAnswerRequest();
        req.setQuestionId(2L);
        req.setAnswerText("My answer");

        AnswerResponse res = examService.submitAnswer(1L, req);
        assertEquals("My answer", res.getAnswerText());
    }

    @Test
    void testSubmitExam() {
        Submission sub = Submission.builder().id(1L).status(SubmissionStatus.IN_PROGRESS).exam(Exam.builder().build()).student(User.builder().build()).build();
        when(submissionRepository.findById(1L)).thenReturn(Optional.of(sub));
        when(submissionRepository.save(any())).thenReturn(sub);

        SubmissionResponse res = examService.submitExam(1L);

        assertEquals(SubmissionStatus.SUBMITTED, res.getStatus());
        verify(gradingService).autoGradeSubmission(sub);
    }
}
