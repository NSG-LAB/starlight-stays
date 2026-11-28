#!/usr/bin/env bash
set -e

GATEWAY_URL="http://localhost:8080"
GREEN='\033[0;32m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

PASSED=0
FAILED=0

assert_eq() {
  local desc="$1"
  local actual="$2"
  local expected="$3"
  if [ "$actual" = "$expected" ]; then
    echo -e "${GREEN}  ✓ PASS:${NC} $desc (got $actual)"
    PASSED=$((PASSED + 1))
  else
    echo -e "${RED}  ✗ FAIL:${NC} $desc (expected $expected, got $actual)"
    FAILED=$((FAILED + 1))
  fi
}

assert_contains() {
  local desc="$1"
  local haystack="$2"
  local needle="$3"
  if [[ "$haystack" == *"$needle"* ]]; then
    echo -e "${GREEN}  ✓ PASS:${NC} $desc"
    PASSED=$((PASSED + 1))
  else
    echo -e "${RED}  ✗ FAIL:${NC} $desc (missing '$needle')"
    FAILED=$((FAILED + 1))
  fi
}

login_role() {
  local user="$1"
  local pass="$2"
  curl -s -X POST "$GATEWAY_URL/api/users/login?username=$user&password=$pass"
}

echo "======================================================================"
echo -e "${BOLD}${CYAN}🛡️ STARLIGHT STAYS — 8-ROLE RBAC & WORKFLOW VERIFICATION SUITE${NC}"
echo "======================================================================"

echo -e "\n${CYAN}▶ 1. Multi-Role Authentication (All 8 Roles)${NC}"
ADMIN_TOK=$(login_role "admin" "password")
MGR_TOK=$(login_role "manager" "Manager@123")
REC_TOK=$(login_role "receptionist" "Reception@123")
GUEST_TOK=$(login_role "guest" "Guest@123")
HK_TOK=$(login_role "housekeeping" "House@123")
ACC_TOK=$(login_role "accountant" "Account@123")
REST_TOK=$(login_role "restaurant" "Chef@123")
MAINT_TOK=$(login_role "maintenance" "Fix@123")

for pair in "SUPER_ADMIN:$ADMIN_TOK" "HOTEL_MANAGER:$MGR_TOK" "RECEPTIONIST:$REC_TOK" "GUEST:$GUEST_TOK" "HOUSEKEEPING_STAFF:$HK_TOK" "ACCOUNTANT:$ACC_TOK" "RESTAURANT_STAFF:$REST_TOK" "MAINTENANCE_STAFF:$MAINT_TOK"; do
  r="${pair%%:*}"
  t="${pair#*:}"
  assert_contains "Role $r obtains valid JWT" "$t" "eyJ"
done

echo -e "\n${CYAN}▶ 2. Unauthenticated (401) & Role-Based Access Control (403)${NC}"
UNAUTH_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$GATEWAY_URL/api/users/admin/users")
assert_eq "Unauthenticated /api/users/admin/users returns 401" "$UNAUTH_CODE" "401"

GUEST_ADMIN_CODE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $GUEST_TOK" "$GATEWAY_URL/api/users/admin/users")
assert_eq "GUEST blocked from /api/users/admin/users (403)" "$GUEST_ADMIN_CODE" "403"

GUEST_OTHER_BK=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $GUEST_TOK" "$GATEWAY_URL/api/bookings/user/admin")
assert_eq "GUEST blocked from other guest's bookings (403)" "$GUEST_OTHER_BK" "403"

REC_ROLES_CODE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $REC_TOK" "$GATEWAY_URL/api/users/admin/roles")
assert_eq "RECEPTIONIST blocked from admin roles endpoint (403)" "$REC_ROLES_CODE" "403"

HK_FIN_CODE=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $HK_TOK" "$GATEWAY_URL/api/payments/reports")
assert_eq "HOUSEKEEPING_STAFF blocked from financial reports (403)" "$HK_FIN_CODE" "403"

ACC_ROOM_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT -H "Authorization: Bearer $ACC_TOK" -H "Content-Type: application/json" -d '{"nightlyRate":999}' "$GATEWAY_URL/api/rooms/1")
assert_eq "ACCOUNTANT blocked from modifying room pricing (403)" "$ACC_ROOM_CODE" "403"

echo -e "\n${CYAN}▶ 3. Booking -> Check-In -> Restaurant Order -> Check-Out -> Invoice -> Housekeeping${NC}"
RAND_OFF=$((RANDOM % 500 + 2500))
CIN=$(date -d "+$RAND_OFF days" +%Y-%m-%d)
COUT=$(date -d "+$((RAND_OFF + 2)) days" +%Y-%m-%d)

BK_RES=$(curl -s -X POST "$GATEWAY_URL/api/bookings" \
  -H "Authorization: Bearer $GUEST_TOK" \
  -H "Content-Type: application/json" \
  -d "{\"roomId\": 1, \"guestName\": \"Rahul Kumar\", \"checkInDate\": \"$CIN\", \"checkOutDate\": \"$COUT\", \"guestCount\": 2}")
BK_ID=$(echo "$BK_RES" | grep -o '"id":[0-9]*' | head -n1 | cut -d':' -f2)
assert_contains "Guest creates reservation with calculated totalAmount" "$BK_RES" "totalAmount"

CI_RES=$(curl -s -X PUT "$GATEWAY_URL/api/bookings/$BK_ID/checkin" -H "Authorization: Bearer $REC_TOK")
assert_contains "Receptionist performs Check-In (status CHECKED_IN)" "$CI_RES" "CHECKED_IN"

RO_RES=$(curl -s -X POST "$GATEWAY_URL/api/restaurant/orders" \
  -H "Authorization: Bearer $REST_TOK" \
  -H "Content-Type: application/json" \
  -d "{\"guestName\":\"Rahul Kumar\",\"roomId\":1,\"bookingId\":$BK_ID,\"items\":[{\"itemName\":\"Celestial Tasting Menu\",\"quantity\":2,\"unitPrice\":120}]}")
RO_ID=$(echo "$RO_RES" | grep -o '"orderId":[0-9]*' | head -n1 | cut -d':' -f2)
assert_contains "Restaurant staff creates room-linked order" "$RO_RES" "PENDING"

RO_UPD=$(curl -s -X PUT "$GATEWAY_URL/api/restaurant/orders/$RO_ID/status" \
  -H "Authorization: Bearer $REST_TOK" \
  -H "Content-Type: application/json" \
  -d '{"orderStatus":"SERVED"}')
assert_contains "Restaurant staff marks order SERVED" "$RO_UPD" "SERVED"

CO_RES=$(curl -s -X PUT "$GATEWAY_URL/api/bookings/$BK_ID/checkout" -H "Authorization: Bearer $REC_TOK")
assert_contains "Receptionist performs Check-Out (status CHECKED_OUT)" "$CO_RES" "CHECKED_OUT"

INV_RES=$(curl -s -H "Authorization: Bearer $ACC_TOK" "$GATEWAY_URL/api/invoices/booking/$BK_ID")
assert_contains "Check-out generated invoice record" "$INV_RES" "INV-SL-"

echo -e "\n${CYAN}▶ 4. Housekeeping & Maintenance Workflows${NC}"
HK_ASSIGN=$(curl -s -X POST "$GATEWAY_URL/api/housekeeping/tasks" \
  -H "Authorization: Bearer $REC_TOK" \
  -H "Content-Type: application/json" \
  -d '{"roomId":1,"taskStatus":"DIRTY","notes":"Post-checkout RBAC test"}')
HK_ID=$(echo "$HK_ASSIGN" | grep -o '"taskId":[0-9]*' | head -n1 | cut -d':' -f2)
assert_contains "Receptionist assigns DIRTY housekeeping task" "$HK_ASSIGN" "DIRTY"

HK_DONE=$(curl -s -X PUT "$GATEWAY_URL/api/housekeeping/tasks/$HK_ID/status" \
  -H "Authorization: Bearer $HK_TOK" \
  -H "Content-Type: application/json" \
  -d '{"taskStatus":"INSPECTED","notes":"Suite inspected & ready"}')
assert_contains "Housekeeping updates task to INSPECTED (restores availability)" "$HK_DONE" "INSPECTED"

MR_CREATE=$(curl -s -X POST "$GATEWAY_URL/api/maintenance/requests" \
  -H "Authorization: Bearer $HK_TOK" \
  -H "Content-Type: application/json" \
  -d '{"roomId":4,"priority":"MEDIUM","description":"Balcony lock adjustment"}')
MR_ID=$(echo "$MR_CREATE" | grep -o '"requestId":[0-9]*' | head -n1 | cut -d':' -f2)
assert_contains "Housekeeping reports maintenance issue" "$MR_CREATE" "OPEN"

MR_DONE=$(curl -s -X PUT "$GATEWAY_URL/api/maintenance/requests/$MR_ID/status" \
  -H "Authorization: Bearer $MAINT_TOK" \
  -H "Content-Type: application/json" \
  -d '{"maintenanceStatus":"COMPLETED","repairNotes":"Replaced latch","expenseAmount":45.00}')
assert_contains "Maintenance staff completes repair with expense" "$MR_DONE" "COMPLETED"

echo -e "\n${CYAN}▶ 5. Duplicate Payment Prevention & Audit Logs${NC}"
TX_REF="TX-RBAC-$RANDOM"
PAY1_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GATEWAY_URL/api/payments/process" \
  -H "Authorization: Bearer $ACC_TOK" \
  -H "Content-Type: application/json" \
  -d "{\"bookingId\":$BK_ID,\"amount\":500,\"transactionReference\":\"$TX_REF\"}")
assert_eq "First payment with unique reference succeeds (201)" "$PAY1_CODE" "201"

PAY2_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GATEWAY_URL/api/payments/process" \
  -H "Authorization: Bearer $ACC_TOK" \
  -H "Content-Type: application/json" \
  -d "{\"bookingId\":$BK_ID,\"amount\":500,\"transactionReference\":\"$TX_REF\"}")
assert_eq "Duplicate payment with same reference rejected (409)" "$PAY2_CODE" "409"

AUDIT_RES=$(curl -s -H "Authorization: Bearer $ADMIN_TOK" "$GATEWAY_URL/api/users/admin/audit-logs")
assert_contains "Audit logs capture authentication events" "$AUDIT_RES" "LOGIN_SUCCESS"

echo -e "\n======================================================================"
echo -e "${BOLD}RBAC TEST SUMMARY:${NC} ${GREEN}$PASSED Passed${NC} / ${RED}$FAILED Failed${NC}"
echo "======================================================================"
[ "$FAILED" -eq 0 ]
