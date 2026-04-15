-- Add verification_count column to analysis_history to track how many times this data was verified
-- This allows us to inform users if their email/phone/URL has been scanned before

alter table analysis_history 
add column verification_count integer default 1 not null;

-- Create an index for faster lookups on input value and verification count
create index idx_analysis_history_input_verification 
on analysis_history(input_value, input_type, verification_count);

-- Note: The actual verification count logic is handled in the application layer via getPreviousVerificationCount()
-- This function queries existing records to show users if their data was previously scanned
