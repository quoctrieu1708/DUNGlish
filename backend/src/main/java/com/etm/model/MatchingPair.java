package com.etm.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "matching_pairs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchingPair {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "left_item", columnDefinition = "TEXT", nullable = false)
    private String leftItem;

    @Column(name = "right_item", columnDefinition = "TEXT", nullable = false)
    private String rightItem;

    @Column(name = "order_index")
    private Integer orderIndex;
}
