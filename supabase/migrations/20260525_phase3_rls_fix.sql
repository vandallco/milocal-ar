-- Phase 3: RLS policies for credit, geo and notification tables

-- Enable RLS for all these tables
ALTER TABLE credit_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE nearby_cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- credit_rules: public read
CREATE POLICY "credit_rules_public_read" ON credit_rules
  FOR SELECT USING (true);

-- credit_packages: public read
CREATE POLICY "credit_packages_public_read" ON credit_packages
  FOR SELECT USING (true);

-- credit_transactions: users read their own, service_role writes
CREATE POLICY "credit_transactions_user_read" ON credit_transactions
  FOR SELECT USING (auth.uid()::text = "userId"::text);

-- credit_purchases: users read their own
CREATE POLICY "credit_purchases_user_read" ON credit_purchases
  FOR SELECT USING (auth.uid()::text = "userId"::text);

-- countries: public read
CREATE POLICY "countries_public_read" ON countries
  FOR SELECT USING (true);

-- delivery_zones: public read
CREATE POLICY "delivery_zones_public_read" ON delivery_zones
  FOR SELECT USING (true);

-- nearby_cities: public read
CREATE POLICY "nearby_cities_public_read" ON nearby_cities
  FOR SELECT USING (true);

-- user_locations: users manage their own
CREATE POLICY "user_locations_user_manage" ON user_locations
  FOR ALL USING (auth.uid()::text = "userId"::text);

-- notifications: users manage their own
CREATE POLICY "notifications_user_manage" ON notifications
  FOR ALL USING (auth.uid()::text = "userId"::text);

-- offer_queue: server only (no policy needed if using service_role only)
CREATE POLICY "offer_queue_service_only" ON offer_queue
  FOR ALL USING (false);

-- location_logs: server only
CREATE POLICY "location_logs_service_only" ON location_logs
  FOR ALL USING (false);
