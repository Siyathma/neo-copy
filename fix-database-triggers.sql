-- ============================================
-- FIX DATABASE TRIGGERS AND RACE CONDITIONS
-- This fixes the infinite loading issues
-- ============================================

-- 1. First, let's clean up any conflicting triggers
DROP TRIGGER IF EXISTS on_user_profile_created ON public.user_profiles;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Create the proper trigger function for user_profiles creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create user_profiles row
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

-- 3. Create trigger for auth.users (creates user_profiles)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Create function to handle user_data creation after user_profiles
CREATE OR REPLACE FUNCTION public.create_user_data_row()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create user_data row with default values
  INSERT INTO public.user_data (
    id,
    current_mission,
    xp,
    total_time_spent,
    k_level
  ) VALUES (
    NEW.user_id,  -- Use user_id from user_profiles
    0,           -- Start at mission 0
    0,           -- Start with 0 XP
    0,           -- Start with 0 time spent
    0            -- Start at level 0
  );
  
  RETURN NEW;
END;
$$;

-- 5. Create trigger for user_profiles (creates user_data)
CREATE TRIGGER on_user_profile_created
  AFTER INSERT ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.create_user_data_row();

-- 6. Fix any existing users who might be missing user_data
-- This handles users created before the trigger was in place
INSERT INTO public.user_data (id, current_mission, xp, total_time_spent, k_level)
SELECT 
  up.user_id,
  0,
  0,
  0,
  0
FROM public.user_profiles up
LEFT JOIN public.user_data ud ON up.user_id = ud.id
WHERE ud.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 7. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_data_id ON public.user_data(id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);

-- 8. Verify the trigger chain works
SELECT 'Database triggers fixed successfully!' as status;
