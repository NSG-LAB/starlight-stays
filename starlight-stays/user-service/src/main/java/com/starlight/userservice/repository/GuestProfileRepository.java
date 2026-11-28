package com.starlight.userservice.repository;

import com.starlight.userservice.entity.GuestProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface GuestProfileRepository extends JpaRepository<GuestProfile, Long> {
    Optional<GuestProfile> findByUserId(Long userId);
}
