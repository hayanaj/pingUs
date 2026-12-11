import { createClient } from "@/lib/supabase/client";

export async function getUserEventRegistration(eventId, userId, includeTeam = false) {
const supabase = createClient();

const { data, error } = await supabase
    .from("registrations")
    .select(includeTeam ? "*, team_registrations(team_name, members)" : "*")
    .eq("event_id", eventId)
    .eq("user_id", userId)
    .maybeSingle();

if (error) throw error;
return data;
}

export async function getActiveRegistrationCount(eventId) {
const supabase = createClient();

const { count, error } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .neq("status", "cancelled");

if (error) throw error;
return count ?? 0;
}

export async function registerForEvent({ eventId, userId, notes = "" }) {
const supabase = createClient();

// Check if user already has a row (e.g., previously cancelled)
const existing = await getUserEventRegistration(eventId, userId);

if (existing) {
    const { data, error } = await supabase
    .from("registrations")
    .update({
        status: "registered",
        notes: notes.trim() || null,
    })
    .eq("id", existing.id)
    .eq("user_id", userId)
    .select()
    .single();

    if (error) throw error;
    return data;
}

const { data, error } = await supabase
    .from("registrations")
    .insert({
    event_id: eventId,
    user_id: userId,
    status: "registered",
    notes: notes.trim() || null,
    })
    .select()
    .single();

if (error) throw error;
return data;
}

export async function registerNamedEventTeam({ eventId, teamName, members, notes }) {
  const { data, error } = await createClient().rpc("register_named_event_team", {
    p_event_id: eventId,
    p_team_name: teamName,
    p_members: members,
    p_notes: notes,
  });
  if (error) throw error;
  return data;
}
