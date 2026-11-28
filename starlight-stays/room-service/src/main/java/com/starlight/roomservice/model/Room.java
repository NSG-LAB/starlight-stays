package com.starlight.roomservice.model;

import jakarta.persistence.*;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "room")
public class Room implements Serializable {
    private static final long serialVersionUID = 2L;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String propertyName;
    private String roomType;
    private BigDecimal nightlyRate;
    private boolean isAvailable = true;

    @Column(name = "room_number", unique = true, length = 32)
    private String roomNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "room_type_id")
    private RoomType roomTypeEntity;

    @Column(name = "room_status", nullable = false, length = 32)
    private String roomStatus = "AVAILABLE";

    @Column(name = "floor_number", nullable = false)
    private Integer floorNumber = 1;

    @Column(length = 100)
    private String city = "Hyderabad";

    @Column(length = 100)
    private String state = "Telangana";

    @Column(length = 255)
    private String address;

    @Column(name = "pin_code", length = 12)
    private String pinCode;

    @Column(name = "hotel_category", length = 64)
    private String hotelCategory = "Luxury Hotels";

    @Column(name = "star_rating")
    private Integer starRating = 5;

    @Column(length = 500)
    private String amenities = "Free Wi-Fi,Air Conditioning,Restaurant,Parking";

    @Column(name = "guest_rating")
    private Double guestRating = 4.8;

    @Column(name = "is_demo_data", nullable = false)
    private boolean isDemoData = true;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public Room() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPropertyName() { return propertyName; }
    public void setPropertyName(String propertyName) { this.propertyName = propertyName; }
    public String getRoomType() { return roomType; }
    public void setRoomType(String roomType) { this.roomType = roomType; }
    public BigDecimal getNightlyRate() { return nightlyRate; }
    public void setNightlyRate(BigDecimal nightlyRate) { this.nightlyRate = nightlyRate; }
    public boolean isAvailable() { return isAvailable; }
    public void setAvailable(boolean available) { isAvailable = available; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public RoomType getRoomTypeEntity() { return roomTypeEntity; }
    public void setRoomTypeEntity(RoomType roomTypeEntity) {
        this.roomTypeEntity = roomTypeEntity;
        if (roomTypeEntity != null) this.roomType = roomTypeEntity.getTypeName();
    }
    public String getRoomStatus() { return roomStatus; }
    public void setRoomStatus(String roomStatus) { this.roomStatus = roomStatus; }
    public Integer getFloorNumber() { return floorNumber; }
    public void setFloorNumber(Integer floorNumber) { this.floorNumber = floorNumber; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPinCode() { return pinCode; }
    public void setPinCode(String pinCode) { this.pinCode = pinCode; }
    public String getHotelCategory() { return hotelCategory; }
    public void setHotelCategory(String hotelCategory) { this.hotelCategory = hotelCategory; }
    public Integer getStarRating() { return starRating; }
    public void setStarRating(Integer starRating) { this.starRating = starRating; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public Double getGuestRating() { return guestRating; }
    public void setGuestRating(Double guestRating) { this.guestRating = guestRating; }
    public boolean isDemoData() { return isDemoData; }
    public void setDemoData(boolean demoData) { isDemoData = demoData; }
    public LocalDateTime getDeletedAt() { return deletedAt; }
    public void setDeletedAt(LocalDateTime deletedAt) { this.deletedAt = deletedAt; }
}
