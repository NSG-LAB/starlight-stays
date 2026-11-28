package com.starlight.roomservice.repository;

import com.starlight.roomservice.model.MaintenanceRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {
    List<MaintenanceRequest> findByOrderByCreatedAtDesc();
    List<MaintenanceRequest> findByAssignedToOrderByCreatedAtDesc(Long assignedTo);
    List<MaintenanceRequest> findByRoomIdAndPriorityAndMaintenanceStatusNotIn(Long roomId, String priority, List<String> excludedStatuses);
}
