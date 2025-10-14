-- ============================================
-- FIX SECURITY DEFINER search_path ISSUES
-- This fixes the security warnings in your dashboard
-- ============================================

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public  -- ← This fixes the security warning
AS $$
BEGIN
  INSERT INTO public.user_profiles (
    user_id,
    email,
    phone,
    full_name,
    age,
    avatar,
    bio
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    CASE 
      WHEN NEW.raw_user_meta_data->>'age' IS NOT NULL 
      THEN (NEW.raw_user_meta_data->>'age')::INTEGER 
      ELSE NULL 
    END,
    COALESCE(NEW.raw_user_meta_data->>'avatar', '/Avatar02.png'),
    ''
  );
  RETURN NEW;
END;
$$;

-- Fix update_updated_at_column function (if it exists)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public  -- ← Fixes security warning
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix set_updated_at function (if it exists)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public  -- ← Fixes security warning
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix get_user_profile function (if it exists)
CREATE OR REPLACE FUNCTION public.get_user_profile(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  email TEXT,
  full_name TEXT,
  avatar TEXT,
  phone TEXT,
  age INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public  -- ← Fixes security warning
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id,
    up.user_id,
    up.email,
    up.full_name,
    up.avatar,
    up.phone,
    up.age
  FROM public.user_profiles up
  WHERE up.user_id = user_id_param;
END;
$$;

-- Fix award_badges_for_user function (if it exists)
CREATE OR REPLACE FUNCTION public.award_badges_for_user(p_user_id UUID, p_badge_id INTEGER)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public  -- ← Fixes security warning
AS $$
BEGIN
  INSERT INTO public.user_badges (user_id, badge_id, earned_at)
  VALUES (p_user_id, p_badge_id, NOW())
  ON CONFLICT DO NOTHING;
END;
$$;

SELECT 'Security DEFINER issues fixed!' as status;




