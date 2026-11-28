#!/usr/bin/env bash
for db in starlight_users starlight_rooms starlight_bookings starlight_payments starlight_reviews starlight_notifications starlight_addons starlight_chat; do
  echo "==================== $db ===================="
  for tbl in $(docker exec postgres psql -U postgres -d "$db" -tAc "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"); do
    echo "--- $db.$tbl ---"
    docker exec postgres psql -U postgres -d "$db" -c "SELECT * FROM \"$tbl\" LIMIT 5;"
  done
done
