BEGIN;
CREATE TABLE notifications (enquiry_id int, provider_id int,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','SENT','FAILED')),
  PRIMARY KEY (enquiry_id, provider_id),
  FOREIGN KEY (enquiry_id, provider_id) REFERENCES assignments ON DELETE CASCADE);
CREATE TABLE notification_attempts (id serial PRIMARY KEY, enquiry_id int, provider_id int, error text,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (enquiry_id, provider_id) REFERENCES notifications ON DELETE CASCADE);
-- Queued in the same transaction as the assignment, so none can be lost
CREATE FUNCTION queue_notification() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN INSERT INTO notifications (enquiry_id, provider_id) VALUES (NEW.enquiry_id, NEW.provider_id); RETURN NEW; END $$;
CREATE TRIGGER assignment_notification AFTER INSERT ON assignments FOR EACH ROW EXECUTE FUNCTION queue_notification();
COMMIT;
