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

export async function createOrganiserEvent(organiserId, payload) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("events")
    .insert({
      organiser_id: organiserId,
      title: cleanText(payload.title),
      description: cleanText(payload.description) || null,
      category: payload.category,
      location: cleanText(payload.location) || null,
      event_date: payload.event_date ? new Date(payload.event_date).toISOString() : null,
      capacity: payload.capacity ? Number(payload.capacity) : null,
      banner_url: cleanText(payload.banner_url) || null,
      status: payload.status || "published",
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateOrganiserEvent(eventId, payload) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("events")
    .update({
      title: cleanText(payload.title),
      description: cleanText(payload.description) || null,
      category: payload.category,
      location: cleanText(payload.location) || null,
      event_date: payload.event_date ? new Date(payload.event_date).toISOString() : null,
      capacity: payload.capacity ? Number(payload.capacity) : null,
      banner_url: cleanText(payload.banner_url) || null,
      status: payload.status || "published",
    })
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