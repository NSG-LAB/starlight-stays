package com.starlight.roomservice.repository;

import com.starlight.roomservice.model.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RoomRepository extends JpaRepository<Room, Long> {
    List<Room> findByPropertyNameAndIsAvailableTrue(String propertyName);
    List<Room> findByIsAvailableTrueAndDeletedAtIsNull();
    List<Room> findByDeletedAtIsNull();
    Optional<Room> findByRoomNumber(String roomNumber);
}
