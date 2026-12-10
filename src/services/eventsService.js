import { createClient } from "@/lib/supabase/client";

export const EVENT_CATEGORIES = [
  "All",
  "Hackathon",
  "Workshop",
  "Talk & Seminar",
  "Competition",
  "Club & Networking",
  "Sports & Recreation",
];

export function isTeamEvent(event) {
  if (!event) return false;
  const mode = event.participation_type ?? event.meta?.participationType;
  const connectEnabled = event.meta?.enableConnect ?? true;
  return mode === "team" && connectEnabled;
}

export async function getPublishedEvents({ search = "", category = "All" } = {}) {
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
    const term = search.trim();
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,location.ilike.%${term}%`
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getFeaturedEvents(limit = 3) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("event_date", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function getEventById(eventId) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .single();

  if (error) throw error;
  return data;
}

export async function getEventExtras(eventId, userId = null) {
  const supabase = createClient();

  const [teammatesRes, reviewsRes, regCountRes, userRegRes] = await Promise.all([
    supabase
      .from("teammate_posts")
      .select(`
        id,
        title,
        role_needed,
        description,
        skills_needed,
        spots_open,
        contact_info,
        created_at,
        profiles (
          full_name,
          email
        )
      `)
      .eq("event_id", eventId)
      .order("created_at", { ascending: false }),

    supabase
      .from("reviews")
      .select(`
        id,
        rating,
        comment,
        created_at,
        profiles (
          full_name
        )
      `)
      .eq("event_id", eventId)
      .order("created_at", { ascending: false }),

    supabase
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId)
      .neq("status", "cancelled"),

    userId
      ? supabase
          .from("registrations")
          .select("id, status")
          .eq("event_id", eventId)
          .eq("user_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  return {
    teammatePosts: teammatesRes.data ?? [],
    reviews: reviewsRes.data ?? [],
    registeredCount: regCountRes.count ?? 0,
    userRegistration: userRegRes.data ?? null,
  };
}