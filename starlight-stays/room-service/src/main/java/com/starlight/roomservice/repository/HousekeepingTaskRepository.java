package com.starlight.roomservice.repository;

import com.starlight.roomservice.model.HousekeepingTask;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HousekeepingTaskRepository extends JpaRepository<HousekeepingTask, Long> {
    List<HousekeepingTask> findByOrderByAssignedDateDesc();
    List<HousekeepingTask> findByAssignedStaffIdOrderByAssignedDateDesc(Long assignedStaffId);
    List<HousekeepingTask> findByTaskStatusOrderByAssignedDateDesc(String taskStatus);
}
