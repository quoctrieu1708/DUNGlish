package com.etm.service;

import com.etm.dto.request.GradeAnswerRequest;
import com.etm.dto.request.GradeSubmissionRequest;
import com.etm.model.*;
import com.etm.repository.AnswerRepository;
import com.etm.repository.SubmissionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@Service
public class GradingService {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AnswerRepository answerRepository;
    
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Transactional
    public void autoGradeSubmission(Submission submission) {
        BigDecimal totalScore = BigDecimal.ZERO;

        for (Answer answer : submission.getAnswers()) {
            Question question = answer.getQuestion();
            QuestionType type = question.getType();
            BigDecimal score = BigDecimal.ZERO;
            boolean isAutoGraded = true;

            try {
                switch (type) {
                    case MULTIPLE_CHOICE:
                        if (answer.getSelectedOption() != null && answer.getSelectedOption().getIsCorrect()) {
                            score = question.getPoints();
                        }
                        break;
                    case FILL_IN_BLANK:
                        if (answer.getAnswerText() != null && question.getCorrectAnswer() != null) {
                            String studentAnswer = answer.getAnswerText().trim().toLowerCase();
                            String correctAnswer = question.getCorrectAnswer().trim().toLowerCase();
                            if (studentAnswer.equals(correctAnswer)) {
                                score = question.getPoints();
                            }
                        }
                        break;
                    case MATCHING:
                        if (answer.getMatchingAnswerJson() != null && !answer.getMatchingAnswerJson().isEmpty()) {
                            Map<String, String> studentPairs = objectMapper.readValue(answer.getMatchingAnswerJson(), new TypeReference<Map<String, String>>() {});
                            List<MatchingPair> correctPairs = question.getMatchingPairs();
                            if (!correctPairs.isEmpty()) {
                                BigDecimal pointsPerPair = question.getPoints().divide(new BigDecimal(correctPairs.size()), 2, RoundingMode.HALF_UP);
                                for (MatchingPair cp : correctPairs) {
                                    String studentRight = studentPairs.get(cp.getLeftItem());
                                    if (studentRight != null && studentRight.equals(cp.getRightItem())) {
                                        score = score.add(pointsPerPair);
                                    }
                                }
                                // Ensure we don't exceed max points due to rounding
                                if (score.compareTo(question.getPoints()) > 0) {
                                    score = question.getPoints();
                                }
                            }
                        }
                        break;
                    case ORDERING:
                        if (answer.getOrderingAnswerJson() != null && !answer.getOrderingAnswerJson().isEmpty()) {
                            List<String> studentOrder = objectMapper.readValue(answer.getOrderingAnswerJson(), new TypeReference<List<String>>() {});
                            List<OrderingItem> correctItems = question.getOrderingItems();
                            // Sort correct items by position just in case
                            correctItems.sort((a, b) -> Integer.compare(a.getCorrectPosition(), b.getCorrectPosition()));
                            
                            if (!correctItems.isEmpty() && studentOrder.size() == correctItems.size()) {
                                BigDecimal pointsPerItem = question.getPoints().divide(new BigDecimal(correctItems.size()), 2, RoundingMode.HALF_UP);
                                for (int i = 0; i < correctItems.size(); i++) {
                                    if (correctItems.get(i).getContent().equals(studentOrder.get(i))) {
                                        score = score.add(pointsPerItem);
                                    }
                                }
                                if (score.compareTo(question.getPoints()) > 0) {
                                    score = question.getPoints();
                                }
                            }
                        }
                        break;
                    case ESSAY:
                        isAutoGraded = false;
                        score = null; // Needs manual grading
                        break;
                    case LISTENING:
                        if (answer.getSelectedOption() != null) {
                            if (answer.getSelectedOption().getIsCorrect()) {
                                score = question.getPoints();
                            }
                        } else {
                            // If they typed text for listening, treat like essay
                            isAutoGraded = false;
                            score = null;
                        }
                        break;
                }
            } catch (Exception e) {
                // If parsing fails, score remains 0, but log error in real app
                score = BigDecimal.ZERO;
            }

            answer.setScore(score);
            answer.setIsAutoGraded(isAutoGraded);
            
            if (score != null) {
                totalScore = totalScore.add(score);
            }
        }

        submission.setTotalScore(totalScore);
    }

    @Transactional
    public Submission gradeSubmission(Long submissionId, GradeSubmissionRequest request) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new RuntimeException("Submission not found"));

        if (submission.getStatus() == SubmissionStatus.IN_PROGRESS) {
            throw new IllegalStateException("Cannot grade an in-progress submission");
        }

        Map<Long, Answer> answerMap = submission.getAnswers().stream()
                .collect(java.util.stream.Collectors.toMap(Answer::getId, a -> a));

        if (request.getAnswers() != null) {
            for (GradeAnswerRequest gar : request.getAnswers()) {
                Answer answer = answerMap.get(gar.getAnswerId());
                if (answer != null) {
                    if (gar.getScore() != null) {
                        answer.setScore(gar.getScore());
                    }
                    if (gar.getFeedback() != null) {
                        answer.setFeedback(gar.getFeedback());
                    }
                }
            }
        }

        submission.setTeacherFeedback(request.getTeacherFeedback());
        submission.setStatus(SubmissionStatus.GRADED);
        calculateTotalScore(submission);

        return submissionRepository.save(submission);
    }

    public void calculateTotalScore(Submission submission) {
        BigDecimal total = BigDecimal.ZERO;
        for (Answer a : submission.getAnswers()) {
            if (a.getScore() != null) {
                total = total.add(a.getScore());
            }
        }
        submission.setTotalScore(total);
    }
}
