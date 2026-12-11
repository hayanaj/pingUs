import { createClient } from "@/lib/supabase/client";

const cleanText = (val) => (typeof val === "string" ? val.trim() : "");

/* ============================
POST-EVENT REVIEWS
============================ */

export async function getAllReviews() {
const supabase = createClient();

const { data, error } = await supabase
    .from("reviews")
    .select(`
    id,
    event_id,
    user_id,
    rating,
    comment,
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

if (error) throw error;
return data ?? [];
}

export async function getUserAttendedEvents(userId) {
const supabase = createClient();

const { data, error } = await supabase
    .from("registrations")
    .select(`
    id,
    status,
    events (
        id,
        title,
        category,
        event_date,
        ends_at,
        location
    )
    `)
    .eq("user_id", userId)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

if (error) throw error;
return (data ?? []).map((row) => row.events).filter(Boolean);
}

export async function submitEventReview({ eventId, userId, rating, comment }) {
const supabase = createClient();

const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));

// Prevent duplicate review by the same user on the same event
const { data: existing, error: checkError } = await supabase
    .from("reviews")
    .select("id")
    .eq("event_id", eventId)
    .eq("user_id", userId)
    .maybeSingle();

if (checkError) throw checkError;

if (existing) {
    const { data, error } = await supabase
    .from("reviews")
    .update({
        rating: numericRating,
        comment: cleanText(comment) || null,
    })
    .eq("id", existing.id)
    .select(`
        id,
        event_id,
        user_id,
        rating,
        comment,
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

const { data, error } = await supabase
    .from("reviews")
    .insert({
    event_id: eventId,
    user_id: userId,
    rating: numericRating,
    comment: cleanText(comment) || null,
    })
    .select(`
    id,
    event_id,
    user_id,
    rating,
    comment,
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

export async function deleteReview(reviewId) {
const supabase = createClient();

const { error } = await supabase
    .from("reviews")
    .delete()
    .eq("id", reviewId);

if (error) throw error;
}

/* ============================
ADMIN MODERATION & ROLES
============================ */

export async function getAdminOverviewData() {
const supabase = createClient();

const [profilesRes, eventsRes, reviewsRes] = await Promise.all([
    supabase
    .from("profiles")
    .select("id, email, full_name, role, created_at")
    .order("created_at", { ascending: false }),
    supabase
    .from("events")
    .select(`
        id,
        title,
        category,
        location,
        event_date,
        capacity,
        status,
        created_at,
        profiles (
        full_name,
        email
        )
    `)
    .order("created_at", { ascending: false }),
    supabase
    .from("reviews")
    .select(`
        id,
        rating,
        comment,
        created_at,
        profiles (
        full_name,
        email
        ),
        events (
        title
        )
    `)
    .order("created_at", { ascending: false }),
]);

if (profilesRes.error) throw profilesRes.error;
if (eventsRes.error) throw eventsRes.error;
if (reviewsRes.error) throw reviewsRes.error;

return {
    profiles: profilesRes.data ?? [],
    events: eventsRes.data ?? [],
    reviews: reviewsRes.data ?? [],
};
}

export async function updateUserRole(profileId, newRole) {
const supabase = createClient();

const { data, error } = await supabase
    .from("profiles")
    .update({
    role: newRole,
    updated_at: new Date().toISOString(),
    })
    .eq("id", profileId)
    .select()
    .single();

if (error) throw error;
return data;
}

export async function updateEventStatusAdmin(eventId, nextStatus) {
const supabase = createClient();

const { data, error } = await supabase
    .from("events")
    .update({ status: nextStatus })
    .eq("id", eventId)
    .select()
    .single();

if (error) throw error;
return data;
}