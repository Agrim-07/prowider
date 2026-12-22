BEGIN;
CREATE TABLE services (id int PRIMARY KEY, name text NOT NULL);
CREATE TABLE providers (id int PRIMARY KEY, name text NOT NULL, active boolean NOT NULL DEFAULT true,
  monthly_quota int NOT NULL DEFAULT 10 CHECK (monthly_quota >= 0));
-- Allocation rules are data: mandatory flag; all other rows form the rotation pool
CREATE TABLE provider_services (provider_id int REFERENCES providers, service_id int REFERENCES services,
  mandatory boolean NOT NULL, PRIMARY KEY (provider_id, service_id));
CREATE TABLE enquiries (id serial PRIMARY KEY, name text NOT NULL, mobile text NOT NULL, city text NOT NULL,
  service_id int NOT NULL REFERENCES services, description text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','ALLOCATED')), pending_reason text,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (mobile, service_id));
CREATE TABLE assignments (enquiry_id int REFERENCES enquiries ON DELETE CASCADE, provider_id int REFERENCES providers,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (enquiry_id, provider_id));
CREATE INDEX ON assignments (provider_id, created_at DESC);
CREATE TABLE quota_usage (provider_id int REFERENCES providers, period text, used int NOT NULL CHECK (used >= 0),
  PRIMARY KEY (provider_id, period));
CREATE TABLE rotation_state (service_id int PRIMARY KEY REFERENCES services, last_provider_id int NOT NULL);

INSERT INTO services SELECT i, 'Service ' || i FROM generate_series(1,3) i;
INSERT INTO providers (id, name) SELECT i, 'Provider ' || i FROM generate_series(1,8) i;
INSERT INTO provider_services
  SELECT p, s, (s=1 AND p=1) OR (s=2 AND p=5) OR (s=3 AND p IN (1,4))
  FROM generate_series(1,8) p, generate_series(1,3) s
  WHERE s=3 OR (s=1 AND p<=4) OR (s=2 AND p>=5);
COMMIT;
