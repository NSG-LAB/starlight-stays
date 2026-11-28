#!/usr/bin/env bash
set -e

GW="http://localhost:8080"
EUREKA="http://localhost:8761"
REPORT_FILE="JURY_TEST_REPORT.md"

PASS=0
FAIL=0
ROWS=""

record() {
  local id="$1"
  local desc="$2"
  local expected="$3"
  local actual="$4"
  local ok="$5"
  if [ "$ok" = "true" ]; then
    echo "  ✓ PASS [$id]: $desc -> $actual"
    PASS=$((PASS + 1))
    ROWS="${ROWS}\n| $id | $desc | $expected | $actual | **PASS** |"
  else
    echo "  ✗ FAIL [$id]: $desc (expected: $expected, actual: $actual)"
    FAIL=$((FAIL + 1))
    ROWS="${ROWS}\n| $id | $desc | $expected | $actual | **FAIL** |"
  fi
}

echo "======================================================================"
echo "🎓 STARLIGHT STAYS — JURY DEMONSTRATION VERIFICATION SUITE"
echo "======================================================================"

# TC-01: Eureka Registration (including 2 ROOM-SERVICE instances)
EUREKA_APPS=$(curl -s -H "Accept: application/json" "$EUREKA/eureka/apps")
ROOM_INST_COUNT=$(echo "$EUREKA_APPS" | grep -o '"instanceId":"room-service-' | wc -l)
record "TC-01" "Eureka Discovery & 2 ROOM-SERVICE instances registered" ">= 2 instances" "$ROOM_INST_COUNT instances" "$([ "$ROOM_INST_COUNT" -ge 2 ] && echo true || echo false)"

# TC-02: Load Balancing across room-service-1 & room-service-2
INST_LIST=""
for i in $(seq 1 8); do
  INST=$(curl -s "$GW/api/rooms/instance" | grep -o 'room-service-[0-9]' || true)
  INST_LIST="$INST_LIST $INST"
done
HAS_1=$(echo "$INST_LIST" | grep -c "room-service-1" || true)
HAS_2=$(echo "$INST_LIST" | grep -c "room-service-2" || true)
record "TC-02" "Gateway LoadBalancer distributes requests across instances" "Both room-service-1 & 2 hit" "inst1=$HAS_1, inst2=$HAS_2" "$([ "$HAS_1" -gt 0 ] && [ "$HAS_2" -gt 0 ] && echo true || echo false)"

# TC-03: Customer Registration
RAND_USER="jury_$(date +%s)"
REG_RES=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$GW/api/users/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$RAND_USER\",\"fullName\":\"Jury Guest\",\"email\":\"$RAND_USER@starlightstays.luxury\",\"password\":\"Guest@123\"}")
REG_CODE=$(echo "$REG_RES" | grep "HTTP:" | cut -d: -f2)
GUEST_TOK=$(echo "$REG_RES" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
GUEST_ID=$(echo "$REG_RES" | grep -o '"userId":[0-9]*' | cut -d: -f2)
record "TC-03" "Customer Registration (POST /api/users/register)" "HTTP 201 + JWT" "HTTP $REG_CODE" "$([ "$REG_CODE" = "201" ] && [ -n "$GUEST_TOK" ] && echo true || echo false)"

# TC-04: Login & Profile Read/Update
ADMIN_TOK=$(curl -s -X POST "$GW/api/users/login?username=admin&password=password")
PROF_CODE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $GUEST_TOK" "$GW/api/users/$GUEST_ID")
record "TC-04" "GET /api/users/{id} returns own user record" "HTTP 200" "HTTP $PROF_CODE" "$([ "$PROF_CODE" = "200" ] && echo true || echo false)"

# TC-05: Security 401 & 403
CODE_401=$(curl -s -o /dev/null -w "%{http_code}" "$GW/api/bookings")
CODE_403=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $GUEST_TOK" "$GW/api/users/1")
record "TC-05" "Unauthenticated request returns 401; Guest accessing user #1 returns 403" "401 & 403" "$CODE_401 & $CODE_403" "$([ "$CODE_401" = "401" ] && [ "$CODE_403" = "403" ] && echo true || echo false)"

# TC-06: Room CRUD (Create -> Read -> Update -> Delete)
CR_ROOM=$(curl -s -X POST "$GW/api/rooms" -H "Authorization: Bearer $ADMIN_TOK" -H "Content-Type: application/json" \
  -d "{\"propertyName\":\"Jury Suite $RAND_USER\",\"roomNumber\":\"J$RANDOM\",\"roomType\":\"Penthouse\",\"nightlyRate\":799.00,\"available\":true}")
NEW_ROOM_ID=$(echo "$CR_ROOM" | grep -o '"id":[0-9]*' | head -n1 | cut -d: -f2)
UPD_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "$GW/api/rooms/$NEW_ROOM_ID" -H "Authorization: Bearer $ADMIN_TOK" -H "Content-Type: application/json" -d '{"nightlyRate":850.00}')
DEL_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$GW/api/rooms/$NEW_ROOM_ID" -H "Authorization: Bearer $ADMIN_TOK")
record "TC-06" "Full Room CRUD (POST -> PUT -> DELETE)" "PUT 200 & DELETE 200" "PUT $UPD_CODE & DELETE $DEL_CODE" "$([ "$UPD_CODE" = "200" ] && [ "$DEL_CODE" = "200" ] && echo true || echo false)"

# TC-07: Date-based Availability -> Booking -> Double Booking Prevention -> Cancellation -> Availability Restored
OFF=$((RANDOM % 400 + 3500))
D_IN=$(date -d "+$OFF days" +%Y-%m-%d)
D_OUT=$(date -d "+$((OFF + 3)) days" +%Y-%m-%d)

BK_RES=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$GW/api/bookings" -H "Authorization: Bearer $GUEST_TOK" -H "Content-Type: application/json" \
  -d "{\"roomId\":1,\"guestName\":\"$RAND_USER\",\"checkInDate\":\"$D_IN\",\"checkOutDate\":\"$D_OUT\",\"guestCount\":2}")
BK_CODE=$(echo "$BK_RES" | grep "HTTP:" | cut -d: -f2)
BK_ID=$(echo "$BK_RES" | grep -o '"id":[0-9]*' | head -n1 | cut -d: -f2)
record "TC-07" "Create Reservation (POST /api/bookings)" "HTTP 201" "HTTP $BK_CODE (ID #$BK_ID)" "$([ "$BK_CODE" = "201" ] && echo true || echo false)"

AVAIL_BLOCKED=$(curl -s "$GW/api/rooms/availability?checkIn=$D_IN&checkOut=$D_OUT")
HAS_ROOM1=$(echo "$AVAIL_BLOCKED" | grep -c '"id":1,' || true)
record "TC-08" "Booked room #1 excluded from date availability search" "Room #1 excluded (0)" "count=$HAS_ROOM1" "$([ "$HAS_ROOM1" = "0" ] && echo true || echo false)"

CONFLICT_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GW/api/bookings" -H "Authorization: Bearer $GUEST_TOK" -H "Content-Type: application/json" \
  -d "{\"roomId\":1,\"guestName\":\"Overlap Guest\",\"checkInDate\":\"$D_IN\",\"checkOutDate\":\"$D_OUT\",\"guestCount\":1}")
record "TC-09" "Double-Booking overlapping dates rejected" "HTTP 409" "HTTP $CONFLICT_CODE" "$([ "$CONFLICT_CODE" = "409" ] && echo true || echo false)"

CANCEL_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$GW/api/bookings/$BK_ID" -H "Authorization: Bearer $GUEST_TOK")
AVAIL_FREED=$(curl -s "$GW/api/rooms/availability?checkIn=$D_IN&checkOut=$D_OUT")
HAS_ROOM1_AFTER=$(echo "$AVAIL_FREED" | grep -c '"id":1,' || true)
record "TC-10" "Cancellation (DELETE) frees room #1 for dates" "DELETE 200 & Room #1 available" "DEL $CANCEL_CODE & count=$HAS_ROOM1_AFTER" "$([ "$CANCEL_CODE" = "200" ] && [ "$HAS_ROOM1_AFTER" -ge 1 ] && echo true || echo false)"

# TC-11: Load Balancer Failover (Stop instance 2 and verify Gateway still serves /api/rooms/instance)
docker stop room-service-2 >/dev/null 2>&1 || true
sleep 6
FAILOVER_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$GW/api/rooms/1")
docker start room-service-2 >/dev/null 2>&1 || true
record "TC-11" "LoadBalancer Failover when room-service-2 stops" "HTTP 200 from instance 1" "HTTP $FAILOVER_CODE" "$([ "$FAILOVER_CODE" = "200" ] && echo true || echo false)"

cat > "$REPORT_FILE" <<EOF
# Starlight Stays & Resorts — Automated Jury Test Report

**Execution Timestamp**: $(date -Iseconds)  
**Summary**: **$PASS Passed / $FAIL Failed**

| Test ID | Description | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :---: |$(echo -e "$ROWS")
EOF

echo "======================================================================"
echo "JURY TEST SUMMARY: $PASS Passed / $FAIL Failed (Report: $REPORT_FILE)"
echo "======================================================================"
[ "$FAIL" -eq 0 ]
