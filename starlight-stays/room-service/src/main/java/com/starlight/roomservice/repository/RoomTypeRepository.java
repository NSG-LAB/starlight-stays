package com.starlight.roomservice.repository;

import com.starlight.roomservice.model.RoomType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {
    Optional<RoomType> findByTypeName(String typeName);
}
