import { createClient } from "@/lib/supabase/client";

const safeTrim = (val) => (typeof val === "string" ? val.trim() : "");

async function attachProfilesById(supabase, rows, idField) {
  const list = rows ?? [];
  const ids = [...new Set(list.map((r) => r?.[idField]).filter(Boolean))];
  if (ids.length === 0) return list;

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", ids);

  if (error || !profiles) return list;

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  return list.map((row) => ({
    ...row,
    profile: profileMap.get(row[idField]) ?? null,
  }));
}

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
      initial_spots,
      spots_open,
      contact_info,
      status,
      created_at,
      profiles (
        id,
        full_name,
        email
      ),
      events (
        id,
        title,
        category,
        event_date,
        ends_at,
        participation_type,
        min_team_size,
        max_team_size,
        enable_connect
      )
    `)
    .neq("status", "removed")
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

  const cleanTitle = safeTrim(title) || safeTrim(roleNeeded);
  if (!cleanTitle) {
    throw new Error("Please enter the role or title needed.");
  }

  const rawSkills = Array.isArray(skillsNeeded)
    ? skillsNeeded.join(",")
    : String(skillsInput ?? skillsNeeded ?? "");

  const skillsArray = rawSkills
    .split(",")
    .map((s) => safeTrim(s))
    .filter(Boolean);

  const spots = Math.max(1, Number(spotsOpen) || 1);

  const { data, error } = await supabase
    .from("teammate_posts")
    .insert({
      event_id: eventId || null,
      user_id: userId,
      title: cleanTitle,
      skills_needed: skillsArray,
      initial_spots: spots,
      spots_open: spots,
      description: safeTrim(description),
      contact_info: safeTrim(contactInfo),
      status: "open",
    })
    .select(`
      id,
      event_id,
      user_id,
      title,
      description,
      skills_needed,
      initial_spots,
      spots_open,
      contact_info,
      status,
      created_at,
      profiles (
        id,
        full_name,
        email
      ),
      events (
        id,
        title,
        category,
        event_date,
        ends_at,
        participation_type,
        min_team_size,
        max_team_size,
        enable_connect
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

export async function removeTeammatePost(postId) {
  const supabase = createClient();

  const { error } = await supabase
    .from("teammate_posts")
    .update({ status: "removed" })
    .eq("id", postId);

  if (error) throw error;
}

export async function deleteTeammatePost(postId) {
  return removeTeammatePost(postId);
}

export async function getOrCreateRequestThread({
  postId,
  requesterId,
  initialMessage = "",
}) {
  const supabase = createClient();

  if (!requesterId) {
    throw new Error("Sign in to start a chat with the poster.");
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("teammate_requests")
    .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
    .eq("post_id", postId)
    .eq("requester_id", requesterId)
    .maybeSingle();

  if (fetchErr) throw fetchErr;

  if (existing) {
    const [enriched] = await attachProfilesById(supabase, [existing], "requester_id");
    return enriched;
  }

  const cleanMsg = safeTrim(initialMessage);
  const { data: created, error: insertErr } = await supabase
    .from("teammate_requests")
    .insert({
      post_id: postId,
      requester_id: requesterId,
      message: cleanMsg || null,
      status: "pending",
      spot_deducted: false,
    })
    .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
    .single();

  if (insertErr) throw insertErr;

  if (cleanMsg) {
    await supabase.from("teammate_messages").insert({
      request_id: created.id,
      sender_id: requesterId,
      body: cleanMsg,
    });
  }

  const [enriched] = await attachProfilesById(supabase, [created], "requester_id");
  return enriched;
}

export async function getThreadsForPost(postId) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("teammate_requests")
    .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
    .eq("post_id", postId)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return attachProfilesById(supabase, data ?? [], "requester_id");
}

export async function getMessagesForThread(requestId) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("teammate_messages")
    .select("id, request_id, sender_id, body, created_at")
    .eq("request_id", requestId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return attachProfilesById(supabase, data ?? [], "sender_id");
}

export async function sendThreadMessage({ requestId, senderId, body }) {
  const supabase = createClient();
  const cleanBody = safeTrim(body);
  if (!cleanBody) return null;

  const { data, error } = await supabase
    .from("teammate_messages")
    .insert({
      request_id: requestId,
      sender_id: senderId,
      body: cleanBody,
    })
    .select("id, request_id, sender_id, body, created_at")
    .single();

  if (error) throw error;

  await supabase
    .from("teammate_requests")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", requestId);

  const [enriched] = await attachProfilesById(supabase, [data], "sender_id");
  return enriched;
}

export async function markThreadAgreedAndDeductSpot({ post, thread }) {
  const supabase = createClient();

  if (thread.spot_deducted) {
    const { data: updatedThread, error } = await supabase
      .from("teammate_requests")
      .update({ status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", thread.id)
      .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
      .single();
    if (error) throw error;
    return { post, thread: updatedThread };
  }

  const nextSpots = Math.max(0, (Number(post.spots_open) || 0) - 1);
  const nextPostStatus = nextSpots === 0 ? "closed" : post.status;

  const { data: updatedPost, error: postErr } = await supabase
    .from("teammate_posts")
    .update({ spots_open: nextSpots, status: nextPostStatus })
    .eq("id", post.id)
    .select()
    .single();
  if (postErr) throw postErr;

  const { data: updatedThread, error: threadErr } = await supabase
    .from("teammate_requests")
    .update({
      status: "accepted",
      spot_deducted: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", thread.id)
    .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
    .single();
  if (threadErr) throw threadErr;

  return { post: updatedPost, thread: updatedThread };
}

export async function restoreSpotForPostOrThread({ post, thread = null }) {
  const supabase = createClient();
  const cap = Number(post.initial_spots) || Math.max(Number(post.spots_open) || 1, 1);
  const nextSpots = Math.min(cap, (Number(post.spots_open) || 0) + 1);
  const nextPostStatus = nextSpots > 0 ? "open" : post.status;

  const { data: updatedPost, error: postErr } = await supabase
    .from("teammate_posts")
    .update({ spots_open: nextSpots, status: nextPostStatus })
    .eq("id", post.id)
    .select()
    .single();
  if (postErr) throw postErr;

  let updatedThread = thread;
  if (thread) {
    const { data: tData, error: threadErr } = await supabase
      .from("teammate_requests")
      .update({
        status: thread.status === "accepted" ? "pending" : thread.status,
        spot_deducted: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", thread.id)
      .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
      .single();
    if (threadErr) throw threadErr;
    updatedThread = tData;
  }

  return { post: updatedPost, thread: updatedThread };
}

export async function setThreadStatus(requestId, status) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("teammate_requests")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", requestId)
    .select("id, post_id, requester_id, message, status, spot_deducted, created_at, updated_at")
    .single();

  if (error) throw error;
  return data;
}