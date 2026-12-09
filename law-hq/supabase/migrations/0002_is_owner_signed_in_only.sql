-- is_owner() is only needed by signed-in users (row level security); visitors can't call it.
revoke execute on function public.is_owner() from anon;
