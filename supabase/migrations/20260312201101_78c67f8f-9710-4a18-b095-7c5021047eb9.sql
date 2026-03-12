
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  job_title text NOT NULL,
  department text NOT NULL,
  expertise text[] DEFAULT '{}',
  email text,
  phone text,
  avatar_url text,
  bio text,
  is_public boolean DEFAULT false,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view public team members"
  ON public.team_members FOR SELECT
  USING (is_active = true AND is_public = true);

CREATE POLICY "Authenticated can view all active team members"
  ON public.team_members FOR SELECT
  TO authenticated
  USING (is_active = true);

CREATE POLICY "Admins can manage team members"
  ON public.team_members FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.team_members (full_name, job_title, department, expertise, email, phone, bio, is_public, sort_order) VALUES
  ('Sarah Chen', 'Head of Customer Service', 'Customer Service', ARRAY['Billing', 'Account Management', 'Escalations'], 'sarah.chen@ice.no', '+47 123 45 678', 'Leading our CS team with 10+ years of experience in telecom support.', true, 1),
  ('Erik Nordmann', 'Senior Technical Support', 'Technical Support', ARRAY['Network Issues', 'Router Setup', 'Fiber Optics'], 'erik.nordmann@ice.no', '+47 234 56 789', 'Solving complex technical challenges and making connectivity seamless.', true, 2),
  ('Maria Olsen', 'Customer Success Manager', 'Customer Service', ARRAY['Onboarding', 'Retention', 'Feedback'], 'maria.olsen@ice.no', '+47 345 67 890', 'Helping customers get the most out of their ice experience.', true, 3),
  ('Anders Berg', 'Knowledge Manager', 'Internal Operations', ARRAY['Documentation', 'Training', 'Process Improvement'], 'anders.berg@ice.no', '+47 456 78 901', 'Keeping our knowledge base sharp and our team informed.', false, 4),
  ('Lisa Haugen', 'Community Manager', 'Marketing', ARRAY['Social Media', 'Community Engagement', 'Content'], 'lisa.haugen@ice.no', '+47 567 89 012', 'Building bridges between ice and our amazing community.', true, 5),
  ('Jonas Bakke', 'Billing Specialist', 'Finance', ARRAY['Invoicing', 'Payment Issues', 'Subscriptions'], 'jonas.bakke@ice.no', '+47 678 90 123', 'Making sure billing is transparent and hassle-free.', false, 6);
