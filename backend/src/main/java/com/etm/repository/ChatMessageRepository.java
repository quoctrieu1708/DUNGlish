package com.etm.repository;

import com.etm.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop50ByRoomIdOrderBySentAtDesc(String roomId);
    List<ChatMessage> findByRoomIdOrderBySentAtAsc(String roomId);
}
