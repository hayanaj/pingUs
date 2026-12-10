import { createClient } from "@/lib/supabase/client";

export async function getUserEventRegistration(eventId, userId) {
const supabase = createClient();

const { data, error } = await supabase
    .from("registrations")
    .select("*")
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