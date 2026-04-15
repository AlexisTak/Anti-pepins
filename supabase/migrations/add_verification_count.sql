-- Add verification_count column to analysis_history to track how many times this data was verified
-- This allows us to inform users if their email/phone/URL has been scanned before

alter table analysis_history 
add column verification_count integer default 1 not null;

-- Create an index for faster lookups on normalized data
create index idx_analysis_history_data_verification 
on analysis_history(data, verification_count);

-- Create a function to increment verification count when duplicate data is scanned
create or replace function increment_verification_count()
returns trigger as $$
begin
  -- Update existing record's verification_count instead of creating new one
  update analysis_history 
  set verification_count = verification_count + 1
  where data = new.data 
    and analysis_type = new.analysis_type
    and id != new.id;
  
  return new;
end;
$$ language plpgsql;

-- Note: The actual verification count logic is handled in the application
-- This function can be extended later if needed for automatic tracking
