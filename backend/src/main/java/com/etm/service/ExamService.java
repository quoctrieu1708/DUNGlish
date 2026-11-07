package com.etm.service;

import com.etm.dto.request.*;
import com.etm.dto.response.*;
import com.etm.exception.ResourceNotFoundException;
import com.etm.model.*;
import com.etm.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ExamService {

    @Autowired
    private ExamRepository examRepository;
    @Autowired
    private ClassroomRepository classroomRepository;
    @Autowired
    private LessonRepository lessonRepository;
    @Autowired
    private QuestionRepository questionRepository;
    @Autowired
    private SubmissionRepository submissionRepository;
    @Autowired
    private AnswerRepository answerRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private QuestionOptionRepository optionRepository;
    @Autowired
    private GradingService gradingService;

    @Transactional
    public ExamResponse createExam(CreateExamRequest request) {
        Classroom classroom = classroomRepository.findById(request.getClassroomId())
                .orElseThrow(() -> new ResourceNotFoundException("Classroom not found"));

        Lesson lesson = null;
        if (request.getLessonId() != null) {
            lesson = lessonRepository.findById(request.getLessonId())
                    .orElseThrow(() -> new ResourceNotFoundException("Lesson not found"));
        }

        Exam exam = Exam.builder()
                .classroom(classroom)
                .lesson(lesson)
                .title(request.getTitle())
                .description(request.getDescription())
                .skillType(request.getSkillType() != null && !request.getSkillType().isBlank() ? request.getSkillType() : "LISTENING")
                .sectionsMetadataJson(request.getSectionsMetadataJson())
                .durationMinutes(request.getDurationMinutes())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .totalPoints(request.getTotalPoints() != null ? request.getTotalPoints() : BigDecimal.ZERO)
                .shuffleQuestions(request.getShuffleQuestions() != null ? request.getShuffleQuestions() : false)
                .status(ExamStatus.PUBLISHED)
                .build();

        Exam savedExam = examRepository.save(exam);

        if (request.getQuestions() != null && !request.getQuestions().isEmpty()) {
            BigDecimal calcTotalPoints = BigDecimal.ZERO;
            for (int i = 0; i < request.getQuestions().size(); i++) {
                CreateQuestionRequest qReq = request.getQuestions().get(i);

                Question question = Question.builder()
                        .exam(savedExam)
                        .content(qReq.getContent())
                        .type(qReq.getType())
                        .points(qReq.getPoints() != null ? qReq.getPoints() : BigDecimal.ONE)
                        .orderIndex(qReq.getOrderIndex() != null ? qReq.getOrderIndex() : i)
                        .sectionOrder(qReq.getSectionOrder() != null ? qReq.getSectionOrder() : (i / 10) + 1)
                        .groupType(qReq.getGroupType())
                        .wordLimitRule(qReq.getWordLimitRule() != null ? qReq.getWordLimitRule() : "NONE")
                        .clueTimestampSec(qReq.getClueTimestampSec())
                        .clueQuote(qReq.getClueQuote())
                        .metadataJson(qReq.getMetadataJson())
                        .correctAnswer(qReq.getCorrectAnswer())
                        .audioFilePath(qReq.getAudioFilePath())
                        .build();

                calcTotalPoints = calcTotalPoints.add(question.getPoints());

                if (qReq.getOptions() != null) {
                    for (int j = 0; j < qReq.getOptions().size(); j++) {
                        CreateOptionRequest oReq = qReq.getOptions().get(j);
                        QuestionOption opt = QuestionOption.builder()
                                .question(question)
                                .content(oReq.getContent())
                                .isCorrect(oReq.getIsCorrect() != null ? oReq.getIsCorrect() : false)
                                .orderIndex(oReq.getOrderIndex() != null ? oReq.getOrderIndex() : j)
                                .build();
                        question.getOptions().add(opt);
                    }
                }

                if (qReq.getMatchingPairs() != null) {
                    for (int j = 0; j < qReq.getMatchingPairs().size(); j++) {
                        CreateMatchingPairRequest mReq = qReq.getMatchingPairs().get(j);
                        MatchingPair mp = MatchingPair.builder()
                                .question(question)
                                .leftItem(mReq.getLeftItem())
                                .rightItem(mReq.getRightItem())
                                .orderIndex(j)
                                .build();
                        question.getMatchingPairs().add(mp);
                    }
                }

                if (qReq.getOrderingItems() != null) {
                    for (CreateOrderingItemRequest oReq : qReq.getOrderingItems()) {
                        OrderingItem oi = OrderingItem.builder()
                                .question(question)
                                .content(oReq.getContent())
                                .correctPosition(oReq.getCorrectPosition())
                                .build();
                        question.getOrderingItems().add(oi);
                    }
                }

                questionRepository.save(question);
            }

            if (request.getTotalPoints() == null || request.getTotalPoints().compareTo(BigDecimal.ZERO) == 0) {
                savedExam.setTotalPoints(calcTotalPoints);
                examRepository.save(savedExam);
            }
        }

        return mapToExamResponse(savedExam);
    }

    @Transactional
    public ExamResponse updateExam(Long id, UpdateExamRequest request) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        if (request.getTitle() != null) exam.setTitle(request.getTitle());
        if (request.getDescription() != null) exam.setDescription(request.getDescription());
        if (request.getSkillType() != null) exam.setSkillType(request.getSkillType());
        if (request.getSectionsMetadataJson() != null) exam.setSectionsMetadataJson(request.getSectionsMetadataJson());
        if (request.getDurationMinutes() != null) exam.setDurationMinutes(request.getDurationMinutes());
        if (request.getStartTime() != null) exam.setStartTime(request.getStartTime());
        if (request.getEndTime() != null) exam.setEndTime(request.getEndTime());
        if (request.getStatus() != null) exam.setStatus(request.getStatus());
        if (request.getShuffleQuestions() != null) exam.setShuffleQuestions(request.getShuffleQuestions());

        return mapToExamResponse(examRepository.save(exam));
    }

    @Transactional
    public void deleteExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));
        questionRepository.deleteByExamId(id);
        examRepository.delete(exam);
    }

    public ExamResponse getExamById(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));
        return mapToExamResponse(exam);
    }

    public PageResponse<ExamResponse> getExamsByClassroom(Long classroomId, Pageable pageable) {
        Page<Exam> page = examRepository.findByClassroomId(classroomId, pageable);
        List<ExamResponse> content = page.getContent().stream().map(this::mapToExamResponse).collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    public List<QuestionResponse> getQuestions(Long examId, boolean includeAnswers) {
        List<Question> questions = questionRepository.findByExamIdOrderByOrderIndexAsc(examId);
        return questions.stream().map(q -> mapToQuestionResponse(q, includeAnswers)).collect(Collectors.toList());
    }

    @Transactional
    public void publishExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));
        exam.setStatus(ExamStatus.PUBLISHED);
        examRepository.save(exam);
    }

    @Transactional
    public void closeExam(Long id) {
        Exam exam = examRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));
        exam.setStatus(ExamStatus.CLOSED);
        examRepository.save(exam);
    }

    @Transactional
    public SubmissionResponse startExam(Long examId, Long studentId) {
        Exam exam = examRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found"));

        if (exam.getStatus() != ExamStatus.PUBLISHED) {
            throw new IllegalStateException("Exam is not published");
        }

        LocalDateTime now = LocalDateTime.now();
        if (exam.getStartTime() != null && now.isBefore(exam.getStartTime())) {
            throw new IllegalStateException("Exam has not started yet");
        }
        if (exam.getEndTime() != null && now.isAfter(exam.getEndTime())) {
            throw new IllegalStateException("Exam has ended");
        }

        if (submissionRepository.existsByExamIdAndStudentIdAndStatusNot(examId, studentId, SubmissionStatus.GRADED)) {
            Submission existing = submissionRepository.findByExamIdAndStudentId(examId, studentId).get();
            if (existing.getStatus() == SubmissionStatus.IN_PROGRESS) {
                return mapToSubmissionResponse(existing, false);
            }
            throw new IllegalStateException("You have already submitted this exam");
        }

        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Submission submission = Submission.builder()
                .exam(exam)
                .student(student)
                .startedAt(now)
                .status(SubmissionStatus.IN_PROGRESS)
                .build();

        submission = submissionRepository.save(submission);
        return mapToSubmissionResponse(submission, false);
    }

    @Transactional
    public AnswerResponse submitAnswer(Long submissionId, SubmitAnswerRequest request) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));

        if (submission.getStatus() != SubmissionStatus.IN_PROGRESS) {
            throw new IllegalStateException("Cannot submit answers for a completed exam");
        }

        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));

        Answer answer = answerRepository.findBySubmissionIdAndQuestionId(submissionId, request.getQuestionId())
                .orElse(Answer.builder()
                        .submission(submission)
                        .question(question)
                        .build());

        answer.setAnswerText(request.getAnswerText());
        answer.setMatchingAnswerJson(request.getMatchingAnswerJson());
        answer.setOrderingAnswerJson(request.getOrderingAnswerJson());

        if (request.getSelectedOptionId() != null) {
            QuestionOption opt = optionRepository.findById(request.getSelectedOptionId()).orElse(null);
            answer.setSelectedOption(opt);
        } else {
            answer.setSelectedOption(null);
        }

        answer = answerRepository.save(answer);
        return mapToAnswerResponse(answer, false);
    }

    @Transactional
    public SubmissionResponse submitExam(Long submissionId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));

        if (submission.getStatus() != SubmissionStatus.IN_PROGRESS) {
            throw new IllegalStateException("Exam is already submitted");
        }

        submission.setSubmittedAt(LocalDateTime.now());
        submission.setStatus(SubmissionStatus.SUBMITTED);

        gradingService.autoGradeSubmission(submission);

        submission = submissionRepository.save(submission);
        return mapToSubmissionResponse(submission, true);
    }

    public SubmissionResponse getSubmission(Long submissionId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        return mapToSubmissionResponse(submission, true);
    }

    public PageResponse<SubmissionResponse> getSubmissionsByExam(Long examId, Pageable pageable) {
        Page<Submission> page = submissionRepository.findByExamId(examId, pageable);
        List<SubmissionResponse> content = page.getContent().stream()
                .map(s -> mapToSubmissionResponse(s, true))
                .collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    public PageResponse<SubmissionResponse> getSubmissionsByStudent(Long studentId, Pageable pageable) {
        Page<Submission> page = submissionRepository.findByStudentId(studentId, pageable);
        List<SubmissionResponse> content = page.getContent().stream()
                .map(s -> mapToSubmissionResponse(s, s.getStatus() == SubmissionStatus.GRADED || s.getStatus() == SubmissionStatus.SUBMITTED))
                .collect(Collectors.toList());
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    private ExamResponse mapToExamResponse(Exam exam) {
        return ExamResponse.builder()
                .id(exam.getId())
                .classroomId(exam.getClassroom().getId())
                .classroomName(exam.getClassroom().getName())
                .lessonId(exam.getLesson() != null ? exam.getLesson().getId() : null)
                .title(exam.getTitle())
                .description(exam.getDescription())
                .skillType(exam.getSkillType() != null ? exam.getSkillType() : "LISTENING")
                .sectionsMetadataJson(exam.getSectionsMetadataJson())
                .durationMinutes(exam.getDurationMinutes())
                .startTime(exam.getStartTime())
                .endTime(exam.getEndTime())
                .status(exam.getStatus())
                .totalPoints(exam.getTotalPoints())
                .shuffleQuestions(exam.getShuffleQuestions())
                .questionCount(questionRepository.countByExamId(exam.getId()))
                .submissionCount(submissionRepository.countByExamIdAndStatus(exam.getId(), SubmissionStatus.SUBMITTED) + submissionRepository.countByExamIdAndStatus(exam.getId(), SubmissionStatus.GRADED))
                .createdAt(exam.getCreatedAt())
                .build();
    }

    private QuestionResponse mapToQuestionResponse(Question q, boolean includeAnswers) {
        List<OptionResponse> opts = q.getOptions().stream().map(o -> OptionResponse.builder()
                .id(o.getId())
                .content(o.getContent())
                .orderIndex(o.getOrderIndex())
                .isCorrect(includeAnswers ? o.getIsCorrect() : null)
                .build()).collect(Collectors.toList());

        List<MatchingPairResponse> pairs = q.getMatchingPairs().stream().map(m -> MatchingPairResponse.builder()
                .id(m.getId())
                .leftItem(m.getLeftItem())
                .rightItem(includeAnswers ? m.getRightItem() : null)
                .build()).collect(Collectors.toList());

        List<OrderingItemResponse> items = q.getOrderingItems().stream().map(o -> OrderingItemResponse.builder()
                .id(o.getId())
                .content(o.getContent())
                .correctPosition(includeAnswers ? o.getCorrectPosition() : null)
                .build()).collect(Collectors.toList());

        return QuestionResponse.builder()
                .id(q.getId())
                .content(q.getContent())
                .type(q.getType())
                .points(q.getPoints())
                .orderIndex(q.getOrderIndex())
                .sectionOrder(q.getSectionOrder() != null ? q.getSectionOrder() : 1)
                .groupType(q.getGroupType())
                .wordLimitRule(q.getWordLimitRule() != null ? q.getWordLimitRule() : "NONE")
                .clueTimestampSec(q.getClueTimestampSec())
                .clueQuote(q.getClueQuote())
                .metadataJson(q.getMetadataJson())
                .correctAnswer(includeAnswers ? q.getCorrectAnswer() : null)
                .audioFilePath(q.getAudioFilePath())
                .options(opts)
                .matchingPairs(pairs)
                .orderingItems(items)
                .build();
    }

    private SubmissionResponse mapToSubmissionResponse(Submission s, boolean showAnswersAndFeedback) {
        UserResponse studentResp = UserResponse.builder()
                .id(s.getStudent().getId())
                .username(s.getStudent().getUsername())
                .fullName(s.getStudent().getFullName())
                .build();

        List<AnswerResponse> answers = new ArrayList<>();
        if (s.getAnswers() != null) {
            answers = s.getAnswers().stream()
                    .map(a -> mapToAnswerResponse(a, showAnswersAndFeedback))
                    .collect(Collectors.toList());
        }

        return SubmissionResponse.builder()
                .id(s.getId())
                .examId(s.getExam().getId())
                .examTitle(s.getExam().getTitle())
                .student(studentResp)
                .startedAt(s.getStartedAt())
                .submittedAt(s.getSubmittedAt())
                .totalScore(s.getTotalScore())
                .maxScore(s.getExam().getTotalPoints())
                .status(s.getStatus())
                .teacherFeedback(showAnswersAndFeedback ? s.getTeacherFeedback() : null)
                .answers(answers)
                .build();
    }

    private AnswerResponse mapToAnswerResponse(Answer a, boolean showGrading) {
        String resolvedCorrectAnswer = a.getQuestion().getCorrectAnswer();
        if ((resolvedCorrectAnswer == null || resolvedCorrectAnswer.isBlank()) && a.getQuestion().getOptions() != null) {
            resolvedCorrectAnswer = a.getQuestion().getOptions().stream()
                    .filter(opt -> Boolean.TRUE.equals(opt.getIsCorrect()))
                    .map(QuestionOption::getContent)
                    .collect(Collectors.joining(" | "));
        }

        return AnswerResponse.builder()
                .id(a.getId())
                .questionId(a.getQuestion().getId())
                .questionContent(a.getQuestion().getContent())
                .questionType(a.getQuestion().getType())
                .sectionOrder(a.getQuestion().getSectionOrder() != null ? a.getQuestion().getSectionOrder() : 1)
                .groupType(a.getQuestion().getGroupType())
                .wordLimitRule(a.getQuestion().getWordLimitRule())
                .clueTimestampSec(a.getQuestion().getClueTimestampSec())
                .clueQuote(a.getQuestion().getClueQuote())
                .answerText(a.getAnswerText())
                .selectedOptionId(a.getSelectedOption() != null ? a.getSelectedOption().getId() : null)
                .selectedOptionContent(a.getSelectedOption() != null ? a.getSelectedOption().getContent() : null)
                .matchingAnswerJson(a.getMatchingAnswerJson())
                .orderingAnswerJson(a.getOrderingAnswerJson())
                .score(showGrading ? a.getScore() : null)
                .maxScore(a.getQuestion().getPoints())
                .feedback(showGrading ? a.getFeedback() : null)
                .isAutoGraded(a.getIsAutoGraded())
                .correctAnswer(showGrading ? resolvedCorrectAnswer : null)
                .build();
    }
}
