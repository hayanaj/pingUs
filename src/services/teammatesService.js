import { createClient } from "@/lib/supabase/client";

export async function getTeammatePosts({ eventId = "all", search = "" } = {}) {
const supabase = createClient();

let query = supabase
    .from("teammate_posts")
    .select(`
    id,
    event_id,
    user_id,
    title,
    description,
    skills_needed,
    spots_open,
    contact_info,
    created_at,
    profiles (
        full_name,
        email
    ),
    events (
        id,
        title,
        category,
        event_date
    )
    `)
    .order("created_at", { ascending: false });

if (eventId && eventId !== "all") {
    query = query.eq("event_id", eventId);
}

if (search.trim()) {
    const term = search.trim();
    query = query.or(
    `title.ilike.%${term}%,description.ilike.%${term}%`
    );
}

const { data, error } = await query;
if (error) throw error;
return data ?? [];
}

export async function createTeammatePost({
eventId,
userId,
title,
skillsInput,
spotsOpen = 1,
description,
contactInfo,
}) {
const supabase = createClient();

// Convert comma-separated string into Postgres text[] array
const skillsArray = (skillsInput || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const { data, error } = await supabase
    .from("teammate_posts")
    .insert({
    event_id: eventId,
    user_id: userId,
    title: title.trim(),
    skills_needed: skillsArray.length > 0 ? skillsArray : null,
    spots_open: Math.max(0, Number(spotsOpen) || 1),
    description: description.trim(),
    contact_info: contactInfo.trim(),
    })
    .select(`
    id,
    event_id,
    user_id,
    title,
    description,
    skills_needed,
    spots_open,
    contact_info,
    created_at,
    profiles (
        full_name,
        email
    ),
    events (
        id,
        title,
        category,
        event_date
    )
    `)
    .single();

if (error) throw error;
return data;
}

export async function updateTeammateSpots(postId, userId, nextSpotsOpen) {
const supabase = createClient();

const { data, error } = await supabase
    .from("teammate_posts")
    .update({ spots_open: Math.max(0, Number(nextSpotsOpen) || 0) })
    .eq("id", postId)
    .eq("user_id", userId)
    .select()
    .single();

if (error) throw error;
return data;
}

export async function deleteTeammatePost(postId) {
  const supabase = createClient();

  const { error } = await supabase
    .from("teammate_posts")
    .delete()
    .eq("id", postId);

  if (error) throw error;
}