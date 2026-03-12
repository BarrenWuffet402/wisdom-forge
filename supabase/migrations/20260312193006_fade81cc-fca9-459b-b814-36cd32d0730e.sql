-- Community (external) forum tables
CREATE TABLE public.community_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  is_pinned boolean DEFAULT false,
  is_locked boolean DEFAULT false,
  view_count integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.community_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
  content text NOT NULL,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_staff_reply boolean DEFAULT false,
  is_solution boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Triggers for updated_at
CREATE TRIGGER update_community_threads_updated_at
  BEFORE UPDATE ON public.community_threads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_community_replies_updated_at
  BEFORE UPDATE ON public.community_replies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS
ALTER TABLE public.community_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;

-- Everyone can read community threads
CREATE POLICY "Community threads are viewable by everyone"
  ON public.community_threads FOR SELECT TO public USING (true);

-- Authenticated users can create threads
CREATE POLICY "Authenticated users can create community threads"
  ON public.community_threads FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id);

-- Authors and admins can update
CREATE POLICY "Authors and admins can update community threads"
  ON public.community_threads FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR has_role(auth.uid(), 'admin'));

-- Admins can delete
CREATE POLICY "Admins can delete community threads"
  ON public.community_threads FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'));

-- Everyone can read community replies
CREATE POLICY "Community replies are viewable by everyone"
  ON public.community_replies FOR SELECT TO public USING (true);

-- Authenticated users can create replies
CREATE POLICY "Authenticated users can create community replies"
  ON public.community_replies FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id);

-- Authors and admins can update replies
CREATE POLICY "Authors and admins can update community replies"
  ON public.community_replies FOR UPDATE TO authenticated
  USING (auth.uid() = author_id OR has_role(auth.uid(), 'admin'));

-- Admins can delete replies
CREATE POLICY "Admins can delete community replies"
  ON public.community_replies FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'));
