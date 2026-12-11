"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import RoleGuard from "@/components/layout/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { getEventById, isTeamEvent } from "@/services/eventsService";
import { updateOrganiserEvent } from "@/services/organiserService";
import EventWizardForm from "@/components/organiser/EventWizardForm";

function EditEventContent() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.eventId;
  const { user, profile } = useAuth();

  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!eventId) return;
    let active = true;

    const loadEvent = async () => {
      setLoading(true);
      try {
        const ev = await getEventById(eventId);
        if (!active) return;

        const pad = (n) => String(n).padStart(2, "0");
        let startDate = "";
        let startTime = "09:00";
        if (ev.event_date) {
          const d = new Date(ev.event_date);
          startDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
          startTime = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }

        const end = ev.ends_at ? new Date(ev.ends_at) : null;
        const endDate = end
          ? `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`
          : "";
        const endTime = end ? `${pad(end.getHours())}:${pad(end.getMinutes())}` : "";

        const close = ev.registration_closes_at ? new Date(ev.registration_closes_at) : null;
        const registrationDeadline = close
          ? `${close.getFullYear()}-${pad(close.getMonth() + 1)}-${pad(close.getDate())}T${pad(close.getHours())}:${pad(close.getMinutes())}`
          : startDate ? `${startDate}T${startTime}` : "";

        setInitialValues({
          title: ev.title || "",
          category: ev.category || "Hackathon",
          location: ev.location || "",
          startDate,
          startTime,
          endDate,
          endTime,
          registrationDeadline,
          capacity: ev.capacity ? String(ev.capacity) : "100",
          banner_url: ev.banner_url || "",
          status: ev.status || "published",
          description: ev.description || "",
          participation_type: isTeamEvent(ev) ? "team" : "individual",
          minTeamSize: ev.min_team_size,
          maxTeamSize: ev.max_team_size,
        });
      } catch (err) {
        if (active) setErrorMsg(err.message || "Could not load event.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadEvent();
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleUpdate = async (payload) => {
    if (!eventId) return;
    await updateOrganiserEvent(eventId, payload);
    router.push("/organiser");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="h-96 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (errorMsg || !initialValues) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-xs text-red-300">
        {errorMsg || "Event not found."}
      </div>
    );
  }

  return (
    <EventWizardForm
      organiserName={
        profile?.full_name || user?.user_metadata?.full_name || "Organiser"
      }
      organiserEmail={user?.email || ""}
      initialValues={initialValues}
      submitLabel="Update Event"
      onSubmitEvent={handleUpdate}
    />
  );
}

export default function EditEventPage() {
  return (
    <RoleGuard allowedRoles={["organiser", "admin"]}>
      <main className="px-4 py-10">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl">
              <div className="h-96 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
            </div>
          }
        >
          <EditEventContent />
        </Suspense>
      </main>
    </RoleGuard>
  );
}