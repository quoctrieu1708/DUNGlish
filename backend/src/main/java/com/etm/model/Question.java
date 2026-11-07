package com.etm.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "questions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Question {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_id", nullable = false)
    private Exam exam;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestionType type;

    @Column(precision = 10, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal points = BigDecimal.ZERO;

    @Column(name = "order_index")
    private Integer orderIndex;

    @Column(name = "section_order")
    @Builder.Default
    private Integer sectionOrder = 1;

    @Column(name = "group_type", length = 64)
    private String groupType;

    @Column(name = "word_limit_rule", length = 64)
    @Builder.Default
    private String wordLimitRule = "NONE";

    @Column(name = "clue_timestamp_sec")
    private Double clueTimestampSec;

    @Column(name = "clue_quote", columnDefinition = "TEXT")
    private String clueQuote;

    @Column(name = "metadata_json", columnDefinition = "TEXT")
    private String metadataJson;

    @Column(name = "correct_answer", columnDefinition = "TEXT")
    private String correctAnswer;

    @Column(name = "audio_file_path")
    private String audioFilePath;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<QuestionOption> options = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<MatchingPair> matchingPairs = new ArrayList<>();

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<OrderingItem> orderingItems = new ArrayList<>();
}
