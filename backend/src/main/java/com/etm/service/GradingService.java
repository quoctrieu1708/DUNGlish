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
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class GradingService {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AnswerRepository answerRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final Map<String, String> WORD_TO_NUMBER = Map.ofEntries(
            Map.entry("zero", "0"), Map.entry("one", "1"), Map.entry("two", "2"),
            Map.entry("three", "3"), Map.entry("four", "4"), Map.entry("five", "5"),
            Map.entry("six", "6"), Map.entry("seven", "7"), Map.entry("eight", "8"),
            Map.entry("nine", "9"), Map.entry("ten", "10"), Map.entry("eleven", "11"),
            Map.entry("twelve", "12"), Map.entry("thirteen", "13"), Map.entry("fourteen", "14"),
            Map.entry("fifteen", "15"), Map.entry("sixteen", "16"), Map.entry("seventeen", "17"),
            Map.entry("eighteen", "18"), Map.entry("nineteen", "19"), Map.entry("twenty", "20"),
            Map.entry("thirty", "30"), Map.entry("forty", "40"), Map.entry("fifty", "50"),
            Map.entry("sixty", "60"), Map.entry("seventy", "70"), Map.entry("eighty", "80"),
            Map.entry("ninety", "90"), Map.entry("first", "1"), Map.entry("second", "2"),
            Map.entry("third", "3"), Map.entry("fourth", "4"), Map.entry("fifth", "5"),
            Map.entry("twentieth", "20"), Map.entry("twenty-fourth", "24"), Map.entry("twenty fourth", "24")
    );

    private static final Map<String, String> UK_TO_US = Map.ofEntries(
            Map.entry("colour", "color"), Map.entry("colours", "colors"),
            Map.entry("flavour", "flavor"), Map.entry("flavours", "flavors"),
            Map.entry("humour", "humor"), Map.entry("labour", "labor"),
            Map.entry("neighbour", "neighbor"), Map.entry("neighbours", "neighbors"),
            Map.entry("favourite", "favorite"), Map.entry("favourites", "favorites"),
            Map.entry("centre", "center"), Map.entry("centres", "centers"),
            Map.entry("theatre", "theater"), Map.entry("theatres", "theaters"),
            Map.entry("metre", "meter"), Map.entry("metres", "meters"),
            Map.entry("kilometre", "kilometer"), Map.entry("kilometres", "kilometers"),
            Map.entry("litre", "liter"), Map.entry("litres", "liters"),
            Map.entry("fibre", "fiber"), Map.entry("fibres", "fibers"),
            Map.entry("organisation", "organization"), Map.entry("organisations", "organizations"),
            Map.entry("organise", "organize"), Map.entry("organised", "organized"),
            Map.entry("realise", "realize"), Map.entry("realised", "realized"),
            Map.entry("recognise", "recognize"), Map.entry("recognised", "recognized"),
            Map.entry("fertiliser", "fertilizer"), Map.entry("fertilisers", "fertilizers"),
            Map.entry("travelling", "traveling"), Map.entry("travelled", "traveled"),
            Map.entry("traveller", "traveler"), Map.entry("travellers", "travelers"),
            Map.entry("cancelling", "canceling"), Map.entry("cancelled", "canceled"),
            Map.entry("defence", "defense"), Map.entry("licence", "license"),
            Map.entry("catalogue", "catalog"), Map.entry("dialogue", "dialog"),
            Map.entry("programme", "program"), Map.entry("programmes", "programs"),
            Map.entry("grey", "gray"), Map.entry("tyre", "tire"), Map.entry("tyres", "tires"),
            Map.entry("aeroplane", "airplane"), Map.entry("aluminium", "aluminum")
    );

    private static final Pattern OPTIONAL_PARENS = Pattern.compile("\\(([^()]+)\\)");

    public List<String> expandOptionalParentheses(String pattern) {
        Matcher matcher = OPTIONAL_PARENS.matcher(pattern);
        if (!matcher.find()) {
            return List.of(pattern.replaceAll("\\s+", " ").trim());
        }
        String before = pattern.substring(0, matcher.start());
        String opt = matcher.group(1);
        String after = pattern.substring(matcher.end());

        Set<String> results = new LinkedHashSet<>();
        results.addAll(expandOptionalParentheses(before + " " + opt + " " + after));
        results.addAll(expandOptionalParentheses(before + " " + after));
        return new ArrayList<>(results);
    }

    public String normalizeCanonical(String input) {
        if (input == null) return "";
        String s = input.toLowerCase(Locale.ROOT).trim()
                .replaceAll("['’`]", "'")
                .replaceAll("[–—-]", " ")
                .replace("%", " percent ")
                .replaceAll("\\bper\\s+cent\\b", "percent")
                .replaceAll("(?<!\\d)[.,;!?]+|[.,;!?]+(?!\\d)", " ")
                .replaceAll("\\s+", " ")
                .trim();

        if (s.isEmpty()) return "";

        String[] rawTokens = s.split(" ");
        List<String> normalizedTokens = new ArrayList<>();
        for (String token : rawTokens) {
            if (token.isBlank()) continue;
            String mapped = WORD_TO_NUMBER.getOrDefault(token, token);
            mapped = mapped.replaceAll("^(\\d+)(st|nd|rd|th)$", "$1");
            mapped = UK_TO_US.getOrDefault(mapped, mapped);
            normalizedTokens.add(mapped);
        }
        return String.join(" ", normalizedTokens);
    }

    public String validateWordLimit(String rawInput, String rule) {
        if (rule == null || rule.isBlank() || "NONE".equalsIgnoreCase(rule)) {
            return null;
        }
        String cleaned = rawInput == null ? "" : rawInput.trim().replaceAll("[.,;!?]+$", "").replaceAll("\\s+", " ");
        if (cleaned.isEmpty()) return null;

        String[] tokens = cleaned.split(" ");
        int wordCount = 0;
        int numberCount = 0;

        for (String token : tokens) {
            String norm = token.toLowerCase(Locale.ROOT).replaceAll("^[$£€¥]|[%°]$", "");
            if (norm.matches("^\\d+([.,:/-]\\d+)*(st|nd|rd|th|am|pm)?$") || WORD_TO_NUMBER.containsKey(norm)) {
                numberCount++;
            } else {
                wordCount++;
            }
        }

        if (tokens.length == 2 && numberCount == 1 && "percent".equalsIgnoreCase(tokens[1])) {
            wordCount = 0;
        }

        int maxWords = 3;
        boolean allowNumber = true;
        switch (rule.toUpperCase(Locale.ROOT)) {
            case "ONE_WORD_ONLY":
                maxWords = 1;
                allowNumber = false;
                break;
            case "ONE_WORD_AND_OR_A_NUMBER":
                maxWords = 1;
                allowNumber = true;
                break;
            case "NO_MORE_THAN_TWO_WORDS":
                maxWords = 2;
                allowNumber = false;
                break;
            case "NO_MORE_THAN_TWO_WORDS_AND_OR_A_NUMBER":
                maxWords = 2;
                allowNumber = true;
                break;
            case "NO_MORE_THAN_THREE_WORDS":
                maxWords = 3;
                allowNumber = false;
                break;
            case "NO_MORE_THAN_THREE_WORDS_AND_OR_A_NUMBER":
                maxWords = 3;
                allowNumber = true;
                break;
            default:
                return null;
        }

        if (!allowNumber && numberCount > 0) {
            return "Sai quy tắc: Không được phép điền chữ số (" + rule + ")";
        }
        if (allowNumber && wordCount == 0 && numberCount == 1) {
            return null;
        }
        if (wordCount > maxWords || (allowNumber && numberCount > 1)) {
            return "Vượt quá giới hạn số từ cho phép (" + rule + ")";
        }
        return null;
    }

    private boolean matchesIeltsAnswer(String studentRaw, String correctPatternRaw) {
        if (studentRaw == null || correctPatternRaw == null) return false;
        String normStudent = normalizeCanonical(studentRaw);
        if (normStudent.isEmpty()) return false;

        // correctPatternRaw can be pipe-separated "(the) bank | 20% | twenty percent" or JSON array
        List<String> patterns = new ArrayList<>();
        String trimmed = correctPatternRaw.trim();
        if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            try {
                patterns = objectMapper.readValue(trimmed, new TypeReference<List<String>>() {});
            } catch (Exception ignored) {
                patterns.add(trimmed);
            }
        } else {
            for (String part : trimmed.split("[|;/]")) {
                if (!part.isBlank()) patterns.add(part.trim());
            }
        }

        for (String p : patterns) {
            for (String expanded : expandOptionalParentheses(p)) {
                if (normalizeCanonical(expanded).equals(normStudent)) {
                    return true;
                }
            }
        }
        return false;
    }

    @Transactional
    public void autoGradeSubmission(Submission submission) {
        BigDecimal totalScore = BigDecimal.ZERO;
        boolean allAutoGraded = true;

        for (Answer answer : submission.getAnswers()) {
            Question question = answer.getQuestion();
            QuestionType type = question.getType();
            BigDecimal score = BigDecimal.ZERO;
            boolean isAutoGraded = true;

            try {
                switch (type) {
                    case MULTIPLE_CHOICE:
                        if (answer.getSelectedOption() != null && Boolean.TRUE.equals(answer.getSelectedOption().getIsCorrect())) {
                            score = question.getPoints();
                        } else if (answer.getAnswerText() != null && question.getCorrectAnswer() != null) {
                            if (matchesIeltsAnswer(answer.getAnswerText(), question.getCorrectAnswer())) {
                                score = question.getPoints();
                            }
                        }
                        break;

                    case FILL_IN_BLANK:
                        if (answer.getAnswerText() != null && question.getCorrectAnswer() != null) {
                            String limitViolation = validateWordLimit(answer.getAnswerText(), question.getWordLimitRule());
                            if (limitViolation != null) {
                                score = BigDecimal.ZERO;
                                answer.setFeedback(limitViolation);
                            } else if (matchesIeltsAnswer(answer.getAnswerText(), question.getCorrectAnswer())) {
                                score = question.getPoints();
                            }
                        }
                        break;

                    case MATCHING:
                        if (answer.getMatchingAnswerJson() != null && !answer.getMatchingAnswerJson().isEmpty()) {
                            Map<String, String> studentPairs = objectMapper.readValue(
                                    answer.getMatchingAnswerJson(),
                                    new TypeReference<Map<String, String>>() {}
                            );
                            List<MatchingPair> correctPairs = question.getMatchingPairs();
                            if (!correctPairs.isEmpty()) {
                                BigDecimal pointsPerPair = question.getPoints().divide(
                                        new BigDecimal(correctPairs.size()), 2, RoundingMode.HALF_UP
                                );
                                for (MatchingPair cp : correctPairs) {
                                    String studentRight = studentPairs.get(cp.getLeftItem());
                                    if (studentRight != null && matchesIeltsAnswer(studentRight, cp.getRightItem())) {
                                        score = score.add(pointsPerPair);
                                    }
                                }
                                if (score.compareTo(question.getPoints()) > 0) {
                                    score = question.getPoints();
                                }
                            }
                        }
                        break;

                    case ORDERING:
                        if (answer.getOrderingAnswerJson() != null && !answer.getOrderingAnswerJson().isEmpty()) {
                            List<String> studentOrder = objectMapper.readValue(
                                    answer.getOrderingAnswerJson(),
                                    new TypeReference<List<String>>() {}
                            );
                            List<OrderingItem> correctItems = question.getOrderingItems();
                            correctItems.sort(Comparator.comparingInt(OrderingItem::getCorrectPosition));

                            if (!correctItems.isEmpty() && studentOrder.size() == correctItems.size()) {
                                BigDecimal pointsPerItem = question.getPoints().divide(
                                        new BigDecimal(correctItems.size()), 2, RoundingMode.HALF_UP
                                );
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
                        allAutoGraded = false;
                        score = null;
                        break;

                    case LISTENING:
                        if (answer.getSelectedOption() != null) {
                            if (Boolean.TRUE.equals(answer.getSelectedOption().getIsCorrect())) {
                                score = question.getPoints();
                            }
                        } else if (answer.getAnswerText() != null && question.getCorrectAnswer() != null) {
                            String limitViolation = validateWordLimit(answer.getAnswerText(), question.getWordLimitRule());
                            if (limitViolation != null) {
                                score = BigDecimal.ZERO;
                                answer.setFeedback(limitViolation);
                            } else if (matchesIeltsAnswer(answer.getAnswerText(), question.getCorrectAnswer())) {
                                score = question.getPoints();
                            }
                        }
                        break;
                }
            } catch (Exception e) {
                score = BigDecimal.ZERO;
            }

            answer.setScore(score);
            answer.setIsAutoGraded(isAutoGraded);

            if (score != null) {
                totalScore = totalScore.add(score);
            }
        }

        submission.setTotalScore(totalScore);
        if (allAutoGraded) {
            submission.setStatus(SubmissionStatus.GRADED);
        }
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
