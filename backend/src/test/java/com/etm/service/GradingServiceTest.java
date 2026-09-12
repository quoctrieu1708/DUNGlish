package com.etm.service;

import com.etm.dto.request.GradeAnswerRequest;
import com.etm.dto.request.GradeSubmissionRequest;
import com.etm.model.*;
import com.etm.repository.AnswerRepository;
import com.etm.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GradingServiceTest {

    @Mock
    private SubmissionRepository submissionRepository;

    @InjectMocks
    private GradingService gradingService;

    @Test
    void testAutoGradeMultipleChoiceCorrect() {
        Question q = Question.builder().type(QuestionType.MULTIPLE_CHOICE).points(BigDecimal.TEN).build();
        QuestionOption opt = QuestionOption.builder().isCorrect(true).build();
        Answer a = Answer.builder().question(q).selectedOption(opt).build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        assertEquals(0, a.getScore().compareTo(BigDecimal.TEN));
        assertEquals(0, sub.getTotalScore().compareTo(BigDecimal.TEN));
        assertTrue(a.getIsAutoGraded());
    }

    @Test
    void testAutoGradeMultipleChoiceIncorrect() {
        Question q = Question.builder().type(QuestionType.MULTIPLE_CHOICE).points(BigDecimal.TEN).build();
        QuestionOption opt = QuestionOption.builder().isCorrect(false).build();
        Answer a = Answer.builder().question(q).selectedOption(opt).build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        assertEquals(0, a.getScore().compareTo(BigDecimal.ZERO));
        assertEquals(0, sub.getTotalScore().compareTo(BigDecimal.ZERO));
    }

    @Test
    void testAutoGradeFillInBlankExact() {
        Question q = Question.builder().type(QuestionType.FILL_IN_BLANK).points(BigDecimal.valueOf(5)).correctAnswer("hello").build();
        Answer a = Answer.builder().question(q).answerText("hello").build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        assertEquals(0, a.getScore().compareTo(BigDecimal.valueOf(5)));
    }

    @Test
    void testAutoGradeFillInBlankCaseInsensitiveTrimmed() {
        Question q = Question.builder().type(QuestionType.FILL_IN_BLANK).points(BigDecimal.valueOf(5)).correctAnswer(" Hello World ").build();
        Answer a = Answer.builder().question(q).answerText("hello world").build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        assertEquals(0, a.getScore().compareTo(BigDecimal.valueOf(5)));
    }

    @Test
    void testAutoGradeMatching() {
        Question q = Question.builder().type(QuestionType.MATCHING).points(BigDecimal.TEN).build();
        q.setMatchingPairs(new ArrayList<>());
        q.getMatchingPairs().add(MatchingPair.builder().leftItem("A").rightItem("1").build());
        q.getMatchingPairs().add(MatchingPair.builder().leftItem("B").rightItem("2").build());

        Answer a = Answer.builder().question(q).matchingAnswerJson("{\"A\":\"1\", \"B\":\"3\"}").build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        // 1 out of 2 correct = 5 points
        assertEquals(0, a.getScore().compareTo(BigDecimal.valueOf(5)));
    }

    @Test
    void testAutoGradeOrdering() {
        Question q = Question.builder().type(QuestionType.ORDERING).points(BigDecimal.TEN).build();
        q.setOrderingItems(new ArrayList<>());
        q.getOrderingItems().add(OrderingItem.builder().content("First").correctPosition(1).build());
        q.getOrderingItems().add(OrderingItem.builder().content("Second").correctPosition(2).build());

        Answer a = Answer.builder().question(q).orderingAnswerJson("[\"First\", \"Wrong\"]").build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        // 1 out of 2 correct = 5 points
        assertEquals(0, a.getScore().compareTo(BigDecimal.valueOf(5)));
    }

    @Test
    void testAutoGradeEssaySkipped() {
        Question q = Question.builder().type(QuestionType.ESSAY).points(BigDecimal.TEN).build();
        Answer a = Answer.builder().question(q).answerText("My long essay").build();
        Submission sub = Submission.builder().answers(Collections.singletonList(a)).build();

        gradingService.autoGradeSubmission(sub);

        assertNull(a.getScore());
        assertEquals(0, sub.getTotalScore().compareTo(BigDecimal.ZERO)); // Nulls ignored in sum
        assertFalse(a.getIsAutoGraded());
    }

    @Test
    void testGradeSubmission() {
        Answer a = Answer.builder().id(1L).build();
        Submission sub = Submission.builder().id(1L).status(SubmissionStatus.SUBMITTED).answers(Collections.singletonList(a)).build();

        when(submissionRepository.findById(1L)).thenReturn(Optional.of(sub));
        when(submissionRepository.save(any())).thenReturn(sub);

        GradeSubmissionRequest req = new GradeSubmissionRequest();
        GradeAnswerRequest gar = new GradeAnswerRequest();
        gar.setAnswerId(1L);
        gar.setScore(BigDecimal.valueOf(8));
        gar.setFeedback("Good");
        req.setAnswers(Collections.singletonList(gar));
        req.setTeacherFeedback("Well done");

        gradingService.gradeSubmission(1L, req);

        assertEquals(0, a.getScore().compareTo(BigDecimal.valueOf(8)));
        assertEquals("Good", a.getFeedback());
        assertEquals(0, sub.getTotalScore().compareTo(BigDecimal.valueOf(8)));
        assertEquals("Well done", sub.getTeacherFeedback());
        assertEquals(SubmissionStatus.GRADED, sub.getStatus());
    }
}
