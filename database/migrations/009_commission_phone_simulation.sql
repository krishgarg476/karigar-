ALTER TABLE karigar.commission_messages ADD COLUMN simulated_by uuid REFERENCES karigar.accounts;
