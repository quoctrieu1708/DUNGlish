package com.etm.repository;

import com.etm.model.MeetSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MeetSessionRepository extends JpaRepository<MeetSession, Long> {
    List<MeetSession> findByTeacherIdOrderByStartedAtDesc(Long teacherId);
    List<MeetSession> findByClassroomIdOrderByStartedAtDesc(Long classroomId);
    List<MeetSession> findByRoomIdOrderByStartedAtDesc(String roomId);
    Optional<MeetSession> findTopByRoomIdOrderByStartedAtDesc(String roomId);
}
