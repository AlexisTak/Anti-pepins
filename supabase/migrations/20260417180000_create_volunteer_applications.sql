-- Create volunteer_applications table for volunteer sign-ups
CREATE TABLE IF NOT EXISTS public.volunteer_applications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  experience text,
  availability text NOT NULL,
  motivation text NOT NULL,
  ip_address inet,
  user_agent text,
  created_at timestamp with time zone DEFAULT now(),
  reviewed boolean DEFAULT false,
  status text DEFAULT 'pending' -- 'pending', 'accepted', 'rejected'
);

-- Enable RLS (Row Level Security)
ALTER TABLE public.volunteer_applications ENABLE ROW LEVEL SECURITY;

-- Create RLS policy: Everyone can insert but only admins can select
CREATE POLICY "Allow public insert" ON public.volunteer_applications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Only admins can view" ON public.volunteer_applications
  FOR SELECT TO authenticated
  USING (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');

-- Create index on email for quick lookups
CREATE INDEX IF NOT EXISTS idx_volunteer_applications_email ON public.volunteer_applications(email);
CREATE INDEX IF NOT EXISTS idx_volunteer_applications_created_at ON public.volunteer_applications(created_at DESC);

-- Add comment
COMMENT ON TABLE public.volunteer_applications IS 'Stores volunteer sign-up applications for Anti-Pepins';
