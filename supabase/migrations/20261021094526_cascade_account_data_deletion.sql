ALTER TABLE public.analyses DROP CONSTRAINT analyses_user_id_fkey,
 ADD CONSTRAINT analyses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey,
 ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.assistant_conversations DROP CONSTRAINT assistant_conversations_user_id_fkey,
 ADD CONSTRAINT assistant_conversations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.temporary_access_grants DROP CONSTRAINT temporary_access_grants_granted_by_fkey,
 ADD CONSTRAINT temporary_access_grants_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES auth.users(id) ON DELETE SET NULL;
