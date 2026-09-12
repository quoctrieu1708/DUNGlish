package com.etm.repository;

import com.etm.model.MatchingPair;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MatchingPairRepository extends JpaRepository<MatchingPair, Long> {
    List<MatchingPair> findByQuestionId(Long questionId);
    void deleteByQuestionId(Long questionId);
}
