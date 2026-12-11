import { createClient } from "@/lib/supabase/client";

export const EVENT_CATEGORIES = [
  "All",
  "Hackathon",
  "Workshop",
  "Talk & Seminar",
  "Competition",
  "Club & Networking",
  "Sports & Recreation",
  "Others",
];

export function isTeamEvent(event) {
  if (!event) return false;
  const mode = String(event.participation_type ?? "").toLowerCase().trim();
  return mode === "team" || mode === "team-based";
}

export async function createEvent(payload = {}, userId) {
  const supabase = createClient();

  const candidate =
    payload.participation_type ??
    payload.participationType ??
    payload.type ??
    payload.eventType ??
    (payload.isTeam === true || payload.is_team === true ? "team" : null) ??
    "individual";

  const normalized = String(candidate).toLowerCase().trim();
  const isTeam =
    normalized === "team" ||
    normalized === "team-based" ||
    normalized === "teambased" ||
    normalized.startsWith("team");

  const participationType = isTeam ? "team" : "individual";

  const row = {
    title: payload.title?.trim(),
    description: payload.description?.trim() || "",
    category: payload.category || "Workshop",
    location: payload.location?.trim() || "FCSIT, Universiti Malaya",
    event_date: payload.event_date || payload.eventDate || null,
    capacity: Number(payload.capacity) || 50,
    banner_url: payload.banner_url || payload.bannerUrl || null,
    status: payload.status === "draft" ? "draft" : "published",
    participation_type: participationType,
    organiser_id: userId,
  };

  const { data, error } = await supabase
    .from("events")
    .insert(row)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

export async function updateEvent(eventId, updates) {
  const supabase = createClient();
  const rawType =
    updates.participation_type ?? updates.participationType;

  const nextRow = { ...updates };
  delete nextRow.participationType;
  delete nextRow.meta;

  if (rawType !== undefined) {
    const isTeam =
      String(rawType).toLowerCase().trim() === "team" ||
      String(rawType).toLowerCase().trim() === "team-based";
    nextRow.participation_type = isTeam ? "team" : "individual";
  }

  const { data, error } = await supabase
    .from("events")
    .update(nextRow)
    .eq("id", eventId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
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

  const [teammatesRes, reviewsRes, seatCountRes, regCountRes, userRegRes] = await Promise.all([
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

    supabase.rpc("count_event_registration_seats", { p_event_id: eventId }),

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
    registeredCount: seatCountRes.data ?? regCountRes.count ?? 0,
    userRegistration: userRegRes.data ?? null,
  };
}