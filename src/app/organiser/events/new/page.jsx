"use client";

import { useRouter } from "next/navigation";
import RoleGuard from "@/components/layout/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { createOrganiserEvent } from "@/services/organiserService";
import EventWizardForm from "@/components/organiser/EventWizardForm";

export default function NewEventPage() {
  const router = useRouter();
  const { user, profile } = useAuth();

  const handleCreate = async (payload) => {
    if (!user?.id) {
      throw new Error("Session not loaded yet. Please wait a moment or sign in again.");
    }
    await createOrganiserEvent(user.id, payload);
    router.push("/organiser");
  };

  return (
    <RoleGuard allowedRoles={["organiser", "admin"]}>
      <main className="px-4 py-10">
        <EventWizardForm
          organiserName={
            profile?.full_name || user?.user_metadata?.full_name || "Organiser"
          }
          organiserEmail={user?.email || ""}
          submitLabel="Publish Event"
          onSubmitEvent={handleCreate}
        />
      </main>
    </RoleGuard>
  );
}