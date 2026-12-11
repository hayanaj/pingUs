import { createClient } from "@/lib/supabase/client";

const safeTrim = (val) => (typeof val === "string" ? val.trim() : "");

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

  const term = safeTrim(search);
  if (term) {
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
  roleNeeded,
  skillsInput,
  skillsNeeded,
  spotsOpen = 1,
  description,
  contactInfo,
} = {}) {
  const supabase = createClient();

  if (!userId) {
    throw new Error("Please sign in to post a teammate request.");
  }

  const rawSkills = Array.isArray(skillsNeeded)
    ? skillsNeeded.join(",")
    : String(skillsInput ?? skillsNeeded ?? "");

  const skillsArray = rawSkills
    .split(",")
    .map((s) => safeTrim(s))
    .filter(Boolean);

  const cleanTitle = safeTrim(title) || safeTrim(roleNeeded);
  const cleanDescription = safeTrim(description);
  const cleanContact = safeTrim(contactInfo);

  if (!cleanTitle) {
    throw new Error("Please enter the role or title needed.");
  }

  const { data, error } = await supabase
    .from("teammate_posts")
    .insert({
      event_id: eventId || null,
      user_id: userId,
      title: cleanTitle,
      skills_needed: skillsArray.length > 0 ? skillsArray : null,
      spots_open: Math.max(1, Number(spotsOpen) || 1),
      description: cleanDescription,
      contact_info: cleanContact,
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