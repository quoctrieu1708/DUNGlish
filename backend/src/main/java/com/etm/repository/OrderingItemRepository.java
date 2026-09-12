package com.etm.repository;

import com.etm.model.OrderingItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderingItemRepository extends JpaRepository<OrderingItem, Long> {
    List<OrderingItem> findByQuestionId(Long questionId);
    void deleteByQuestionId(Long questionId);
}
