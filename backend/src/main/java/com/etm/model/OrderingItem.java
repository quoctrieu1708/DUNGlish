package com.etm.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "ordering_items")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderingItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "correct_position", nullable = false)
    private Integer correctPosition;
}
