package com.etm.repository;

import com.etm.model.ClassStatus;
import com.etm.model.Classroom;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClassroomRepository extends JpaRepository<Classroom, Long> {
    Page<Classroom> findByTeacherId(Long teacherId, Pageable pageable);
    Page<Classroom> findByStatus(ClassStatus status, Pageable pageable);
    Page<Classroom> findByNameContainingIgnoreCase(String name, Pageable pageable);
    boolean existsByCode(String code);
    long countByStatus(ClassStatus status);
    long countByTeacherId(Long teacherId);
}
