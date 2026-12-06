import { createClient } from "@/lib/supabase/client";

export async function fetchEvents({ search = "", category = "All" } = {}) {
const supabase = createClient();
let query = supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("event_date", { ascending: true });

if (category && category !== "All") {
    query = query.eq("category", category);
}

if (search.trim()) {
    query = query.ilike("title", `%${search.trim()}%`);
}

const { data, error } = await query;
if (error) throw error;
return data ?? [];
}