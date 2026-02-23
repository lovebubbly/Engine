import os
from supabase import create_client

SUPABASE_URL = "https://xwxxsgkkkivrnrtsxjls.supabase.co"
SUPABASE_KEY = "sb_publishable_4aetjx3T1sUsg_nbo82yhg_J-TaDbr9"

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
users = supabase.table("ideas").select("user_id").limit(1).execute()
if users.data:
    print(users.data[0]["user_id"])
else:
    print("No users found.")
