BEGIN;
ALTER TABLE providers ADD COLUMN subscribed boolean NOT NULL DEFAULT false;
CREATE TABLE payments (id serial PRIMARY KEY, provider_id int NOT NULL REFERENCES providers,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','SUCCESS','FAILED')), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE webhook_events (event_id text PRIMARY KEY, payment_id int NOT NULL REFERENCES payments,
  type text NOT NULL, outcome text, received_at timestamptz NOT NULL DEFAULT now());
COMMIT;
