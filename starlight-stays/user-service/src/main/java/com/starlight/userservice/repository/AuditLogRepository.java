package com.starlight.userservice.repository;

import com.starlight.userservice.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findTop100ByOrderByTimestampDesc();
    List<AuditLog> findByModuleNameOrderByTimestampDesc(String moduleName);
    List<AuditLog> findByUserIdOrderByTimestampDesc(Long userId);
}
