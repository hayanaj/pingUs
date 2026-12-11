import { createClient } from "@/lib/supabase/client";

export async function getOrganiserEvents(organiserId) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("organiser_id", organiserId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

const cleanText = (val) => (typeof val === "string" ? val.trim() : "");

function normalizeParticipationType(payload = {}) {
  const raw =
    payload.participation_type ??
    payload.participationType ??
    payload.meta?.participationType;

  const val = String(raw ?? "").toLowerCase().trim();
  return val === "team" || val === "team-based" || val.startsWith("team")
    ? "team"
    : "individual";
}

export async function createOrganiserEvent(organiserId, payload = {}) {
  const supabase = createClient();

  if (!organiserId) {
    throw new Error("You must be signed in to create an event.");
  }

  const { data, error } = await supabase
    .from("events")
    .insert({
      organiser_id: organiserId,
      title: cleanText(payload.title),
      description: cleanText(payload.description) || null,
      category: payload.category || "Workshop",
      location: cleanText(payload.location) || "FCSIT, Universiti Malaya",
      event_date: payload.event_date
        ? new Date(payload.event_date).toISOString()
        : null,
      ends_at: payload.ends_at,
      registration_closes_at: payload.registration_closes_at,
      capacity:
        payload.capacity !== undefined && payload.capacity !== null && payload.capacity !== ""
          ? Number(payload.capacity)
          : 50,
      banner_url: cleanText(payload.banner_url) || null,
      status: payload.status === "draft" ? "draft" : "published",
      participation_type: normalizeParticipationType(payload),
      min_team_size: payload.min_team_size,
      max_team_size: payload.max_team_size,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateOrganiserEvent(eventId, payload = {}) {
  const supabase = createClient();

  if (!eventId) throw new Error("Missing event ID for update.");

  const updates = {
    title: cleanText(payload.title),
    description: cleanText(payload.description) || null,
    category: payload.category,
    location: cleanText(payload.location) || null,
    event_date: payload.event_date,
    ends_at: payload.ends_at,
    registration_closes_at: payload.registration_closes_at,
    min_team_size: payload.min_team_size,
    max_team_size: payload.max_team_size,
    capacity: payload.capacity,
    banner_url: cleanText(payload.banner_url) || null,
    status: payload.status || "published",
  };

  const { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", eventId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteOrganiserEvent(eventId) {
  const supabase = createClient();

  const { error } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId);

  if (error) throw error;
}

export async function getEventParticipants(eventId) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("registrations")
    .select(`
      id,
      user_id,
      status,
      notes,
      created_at,
      team_registrations (team_name, members),
      profiles (
        full_name,
        email
      )
    `)
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}