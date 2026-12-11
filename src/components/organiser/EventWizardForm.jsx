"use client";

import { useState } from "react";
import Link from "next/link";
import { EVENT_CATEGORIES } from "@/services/eventsService";

const CATEGORY_OPTIONS = EVENT_CATEGORIES.filter((c) => c !== "All");

const FCSIT_VENUES = [
"Dewan Kuliah 1 (DK1), FCSIT",
"Dewan Kuliah 2 (DK2), FCSIT",
"The Cube, FCSIT",
"Multimedia Lab 1, FCSIT",
"Micro Lab 2, FCSIT",
"Foyer Block A, FCSIT",
"Auditorium, Perdanasiswa UM",
"Online (Microsoft Teams / Zoom)",
"Other / Custom Venue",
];

const STEPS = [
{ id: 1, title: "Organiser", subtitle: "Your account" },
{ id: 2, title: "Event Details", subtitle: "About your event" },
{ id: 3, title: "Banner", subtitle: "Upload image" },
{ id: 4, title: "Ticketing", subtitle: "Entry & capacity" },
];

export default function EventWizardForm({
organiserName = "Organiser",
organiserEmail = "",
initialValues = null,
submitLabel = "Publish Event",
onSubmitEvent,
}) {
const [step, setStep] = useState(2);

const editing = initialValues !== null;
const initialParticipation =
    initialValues?.participation_type === "team" ||
    initialValues?.participationType === "team"
    ? "team"
    : "individual";

const [title, setTitle] = useState(initialValues?.title || "");
const [category, setCategory] = useState(
    initialValues?.category || CATEGORY_OPTIONS[0] || "Hackathon"
);
const [participationType, setParticipationType] = useState(initialParticipation);
const [minTeamSize, setMinTeamSize] = useState(initialValues?.minTeamSize || 2);
const [maxTeamSize, setMaxTeamSize] = useState(initialValues?.maxTeamSize || 4);
const [enableConnect, setEnableConnect] = useState(
    initialValues?.enableConnect ?? true
);

const [startDate, setStartDate] = useState(initialValues?.startDate || "");
const [startTime, setStartTime] = useState(initialValues?.startTime || "09:00");
const [registrationDeadline, setRegistrationDeadline] = useState(initialValues?.registrationDeadline || "");
const [endDate, setEndDate] = useState(initialValues?.endDate || "");
const [endTime, setEndTime] = useState(initialValues ? initialValues.endTime : "17:00");

const initialVenueInList = FCSIT_VENUES.includes(initialValues?.location)
    ? initialValues.location
    : initialValues?.location
    ? "Other / Custom Venue"
    : FCSIT_VENUES[0];

const [selectedVenue, setSelectedVenue] = useState(initialVenueInList);
const [customVenue, setCustomVenue] = useState(
    initialVenueInList === "Other / Custom Venue"
    ? initialValues?.location || ""
    : ""
);
const [description, setDescription] = useState(
    initialValues?.description || ""
);

const [bannerPreview, setBannerPreview] = useState(
    initialValues?.banner_url || ""
);
const [bannerUrl, setBannerUrl] = useState(initialValues?.banner_url || "");
const [bannerFileName, setBannerFileName] = useState("");

const [eventFeeType, setEventFeeType] = useState(
    initialValues?.eventFeeType || "free"
);
const [tickets, setTickets] = useState(
    initialValues?.tickets || [{ name: "General Admission", price: "0.00" }]
);
const [capacity, setCapacity] = useState(initialValues?.capacity || "100");
const [status, setStatus] = useState(initialValues?.status || "published");

const [stepError, setStepError] = useState("");
const [submitting, setSubmitting] = useState(false);

const resolvedLocation =
    selectedVenue === "Other / Custom Venue"
    ? (customVenue ?? "").trim()
    : selectedVenue;

const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
    setStepError("Valid file formats: JPG, PNG.");
    return;
    }

    if (file.size > 500 * 1024) {
    setStepError(
        "Image must be under 500 KB for direct preview, or paste a banner URL below."
    );
    return;
    }

    setStepError("");
    setBannerFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
    if (typeof reader.result === "string") {
        setBannerPreview(reader.result);
        setBannerUrl(reader.result);
    }
    };
    reader.readAsDataURL(file);
};

const handleAddTicket = () => {
    setTickets((prev) => [...prev, { name: "", price: "0.00" }]);
};

const handleUpdateTicket = (idx, field, val) => {
    setTickets((prev) =>
    prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
};

const handleRemoveTicket = (idx) => {
    setTickets((prev) => prev.filter((_, i) => i !== idx));
};

const startsAt = Date.parse(`${startDate}T${startTime}`);
const deadline = Date.parse(registrationDeadline);
const deadlineError = !Number.isFinite(deadline)
    ? "Choose a registration closing date and time."
    : deadline > startsAt
    ? "Registration must close at or before the event starts."
    : "";

const validateAndNext = () => {
    setStepError("");

    if (step === 2) {
    if (!title.trim()) {
        setStepError("Please enter an Event Title.");
        return;
    }
    if (!startDate) {
        setStepError("Please select a Start Date.");
        return;
    }
    if (deadlineError) {
        setStepError(deadlineError);
        return;
    }
    if (!resolvedLocation) {
        setStepError("Please select or enter a Location.");
        return;
    }
    if (!description.trim()) {
        setStepError("Please provide an Event Description.");
        return;
    }
    }

    setStep((prev) => Math.min(4, prev + 1));
};

const handleFinalSubmit = async () => {
    if (submitting) return;
    setStepError("");
    setSubmitting(true);

    try {
    const endsAt = Date.parse(`${endDate || startDate}T${endTime}`);
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt <= startsAt) {
        throw new Error("Choose an end date and time after the event starts.");
    }

    if (deadlineError) {
        throw new Error(deadlineError);
    }

    await onSubmitEvent({
        title: (title ?? "").trim(),
        category,
        participation_type: participationType === "team" ? "team" : "individual",
        ...(participationType === "team" && {
            min_team_size: minTeamSize,
            max_team_size: maxTeamSize,
        }),
        location: resolvedLocation,
        event_date: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        registration_closes_at: new Date(deadline).toISOString(),
        capacity: capacity ? Number(capacity) : 50,
        banner_url: (bannerUrl ?? "").trim() || null,
        status,
        description: (description ?? "").trim(),
    });
    } catch (err) {
    setStepError(err?.message || "Could not save event.");
    setSubmitting(false);
    }
};

return (
    <div className="mx-auto max-w-4xl space-y-8">
    {/* 4-Step Progress Bar */}
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {STEPS.map((s) => {
            const isDone = step > s.id;
            const isCurrent = step === s.id;

            return (
            <button
                key={s.id}
                type="button"
                onClick={() => {
                if (s.id >= 2) {
                    setStepError("");
                    setStep(s.id);
                }
                }}
                className="text-left focus:outline-none"
            >
                <div
                className={`h-1 w-full rounded-full transition ${
                    isDone || isCurrent
                    ? "bg-[#B55DD5]"
                    : "bg-[var(--border-subtle)]"
                }`}
                />
                <div className="mt-3 flex items-center gap-2.5">
                <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition ${
                    isDone
                        ? "bg-[#B55DD5] text-white"
                        : isCurrent
                        ? "bg-[#E879F9]/25 text-[#E879F9] ring-1 ring-[#E879F9]"
                        : "bg-[var(--bg-canvas)] text-[var(--text-muted)]"
                    }`}
                >
                    {isDone ? "✓" : s.id}
                </span>
                <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {s.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                    {s.subtitle}
                    </p>
                </div>
                </div>
            </button>
            );
        })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
        <span>
            Verified Organiser:{" "}
            <strong className="text-[#C6A0D4]">{organiserName}</strong>
            {organiserEmail ? ` (${organiserEmail})` : ""}
        </span>
        <span>Step {step} of 4</span>
        </div>
    </div>

    {/* Main Wizard Card */}
    <div className="space-y-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        {/* STEP 2: EVENT DETAILS */}
        {step === 2 && (
        <div className="space-y-8">
            <section className="space-y-5">
            <h2 className="text-2xl font-bold">Event Details</h2>

            <div className="grid items-center gap-2 sm:grid-cols-[180px_1fr]">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Event Title <span className="text-[#E879F9]">*</span>
                </label>
                <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter the name of your event"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>

            <div className="grid items-center gap-2 sm:grid-cols-[180px_1fr]">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Event Category <span className="text-[#E879F9]">*</span>
                </label>
                <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                >
                {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                    {cat}
                    </option>
                ))}
                </select>
            </div>

            <div className="grid items-center gap-2 sm:grid-cols-[180px_1fr]">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Participation Type <span className="text-[#E879F9]">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-6 text-sm">
                {[
                    { id: "individual", label: "Individual" },
                    { id: "team", label: "Team-based" },
                ].map((opt) => (
                    <label
                    key={opt.id}
                    className="flex cursor-pointer items-center gap-2 text-xs font-medium"
                    >
                    <input
                        type="radio"
                        name="participationType"
                        disabled={editing}
                        checked={participationType === opt.id}
                        onChange={() => setParticipationType(opt.id)}
                        className="accent-[#B55DD5]"
                    />
                    <span>{opt.label}</span>
                    </label>
                ))}
                {editing && (
                    <p className="text-xs text-[var(--text-muted)]">
                    Participation type is locked after creation.
                    </p>
                )}
                </div>
            </div>
            </section>

            {/* Conditional Team Settings */}
            {participationType === "team" && (
            <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <h3 className="text-lg font-bold">Team Settings</h3>

                <div className="grid gap-6 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Min Team Size <span className="text-[#E879F9]">*</span>
                    </span>
                    <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() =>
                        setMinTeamSize((n) => Math.max(1, n - 1))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-sm font-bold hover:border-[#C6A0D4]"
                    >
                        −
                    </button>
                    <span className="w-6 text-center text-base font-bold">
                        {minTeamSize}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                        setMinTeamSize((n) => n + 1);
                        setMaxTeamSize((m) => Math.max(m, minTeamSize + 1));
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-sm font-bold hover:border-[#C6A0D4]"
                    >
                        +
                    </button>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Max Team Size <span className="text-[#E879F9]">*</span>
                    </span>
                    <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() =>
                        setMaxTeamSize((n) => Math.max(minTeamSize, n - 1))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-sm font-bold hover:border-[#C6A0D4]"
                    >
                        −
                    </button>
                    <span className="w-6 text-center text-base font-bold">
                        {maxTeamSize}
                    </span>
                    <button
                        type="button"
                        onClick={() => setMaxTeamSize((n) => n + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-sm font-bold hover:border-[#C6A0D4]"
                    >
                        +
                    </button>
                    </div>
                </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 pt-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                    type="checkbox"
                    checked={enableConnect}
                    onChange={(e) => setEnableConnect(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#B55DD5]"
                />
                <span>
                    Enable &ldquo;Connect&rdquo; feature (Teammate Finder)
                </span>
                </label>
            </section>
            )}

            {/* Date & Time */}
            <section className="space-y-4">
            <h3 className="text-xl font-bold">Date &amp; Time</h3>

            <div className="grid items-start gap-3 sm:grid-cols-[180px_1fr]">
                <label className="pt-2 text-xs font-semibold text-[var(--text-secondary)]">
                Session(s) <span className="text-[#E879F9]">*</span>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    Start Date <span className="text-[#E879F9]">*</span>
                    </span>
                    <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    Start Time <span className="text-[#E879F9]">*</span>
                    </span>
                    <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>

                <div>
                    <label htmlFor="event-end-date" className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                        End Date (defaults to start date)
                    </label>
                    <input
                    id="event-end-date"
                    type="date"
                    min={startDate}
                    value={endDate || startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>
                <div>
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                    End Time <span className="text-[#E879F9]">*</span>
                    </span>
                    <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[#C6A0D4] focus:outline-none"
                    />
                </div>
                </div>
            </div>
            </section>

            <div className="grid items-center gap-2 sm:grid-cols-[180px_1fr]">
                <label htmlFor="registration-deadline" className="text-xs font-semibold text-[var(--text-secondary)]">
                    Registration closes <span className="text-[#E879F9]">*</span>
                </label>
                <div>
                    <input
                        id="registration-deadline"
                        type="datetime-local"
                        required
                        max={startDate && startTime ? `${startDate}T${startTime}` : undefined}
                        value={registrationDeadline}
                        onChange={(e) => setRegistrationDeadline(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    />
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Closes at or before the event starts. Uses your local time.
                    </p>
                </div>
            </div>

            {/* Location */}
            <section className="space-y-4">
            <h3 className="text-xl font-bold">Location</h3>

            <div className="grid items-start gap-3 sm:grid-cols-[180px_1fr]">
                <label className="pt-2 text-xs font-semibold text-[var(--text-secondary)]">
                Where will your event take place?{" "}
                <span className="text-[#E879F9]">*</span>
                </label>

                <div className="space-y-2.5">
                <select
                    value={selectedVenue}
                    onChange={(e) => setSelectedVenue(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                >
                    {FCSIT_VENUES.map((venue) => (
                    <option key={venue} value={venue}>
                        {venue}
                    </option>
                    ))}
                </select>

                {selectedVenue === "Other / Custom Venue" && (
                    <input
                    type="text"
                    required
                    value={customVenue}
                    onChange={(e) => setCustomVenue(e.target.value)}
                    placeholder="Enter venue or meeting link..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                    />
                )}
                </div>
            </div>
            </section>

            {/* Additional Information */}
            <section className="space-y-4">
            <h3 className="text-xl font-bold">Additional Information</h3>

            <div className="grid items-start gap-3 sm:grid-cols-[180px_1fr]">
                <label className="pt-2 text-xs font-semibold text-[var(--text-secondary)]">
                Event Description <span className="text-[#E879F9]">*</span>
                </label>

                <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what's special about your event & other important details."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>
            </section>
        </div>
        )}

        {/* STEP 3: BANNER UPLOAD */}
        {step === 3 && (
        <div className="space-y-6">
            <div>
            <h2 className="text-2xl font-bold">Upload Image</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
                Valid file formats: JPG, PNG.
            </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <label className="flex cursor-pointer flex-wrap items-center gap-3">
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold hover:border-[#C6A0D4]">
                Choose File
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                {bannerFileName || "No file chosen"}
                </span>
                <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                className="hidden"
                />
            </label>
            </div>

            <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Or paste an external Banner Image URL (Optional)
            </label>
            <input
                type="url"
                value={(bannerUrl || "").startsWith("data:") ? "" : bannerUrl || ""}
                onChange={(e) => {
                setBannerUrl(e.target.value);
                setBannerPreview(e.target.value);
                }}
                placeholder="https://..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
            />
            </div>

            {bannerPreview && (
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                <img
                src={bannerPreview}
                alt="Event banner preview"
                className="max-h-64 w-full object-cover"
                />
            </div>
            )}
        </div>
        )}

        {/* STEP 4: TICKETING & CAPACITY */}
        {step === 4 && (
        <div className="space-y-8">
            <section className="space-y-4">
            <h2 className="text-2xl font-bold">
                What type of event are you running?
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
                <button
                type="button"
                onClick={() => setEventFeeType("ticketed")}
                className={`flex flex-col items-center justify-center rounded-2xl border p-8 text-center transition ${
                    eventFeeType === "ticketed"
                    ? "border-[#B55DD5] bg-[#B55DD5]/15"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[#C6A0D4]"
                }`}
                >
                <span className="text-2xl">🎟️</span>
                <span className="mt-3 text-base font-bold">Ticketed Event</span>
                <span className="mt-1 text-xs text-[var(--text-muted)]">
                    My event requires tickets for entry
                </span>
                </button>

                <button
                type="button"
                onClick={() => setEventFeeType("free")}
                className={`flex flex-col items-center justify-center rounded-2xl border p-8 text-center transition ${
                    eventFeeType === "free"
                    ? "border-[#B55DD5] bg-[#B55DD5]/15"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[#C6A0D4]"
                }`}
                >
                <span className="rounded-full border border-[#C6A0D4] px-3 py-1 text-xs font-extrabold text-[#C6A0D4]">
                    FREE
                </span>
                <span className="mt-3 text-base font-bold">Free Event</span>
                <span className="mt-1 text-xs text-[var(--text-muted)]">
                    I&apos;m running a free event
                </span>
                </button>
            </div>
            </section>

            {/* Conditional Ticket Tiers */}
            {eventFeeType === "ticketed" && (
            <section className="space-y-4">
                <h3 className="text-xl font-bold">
                What tickets are you selling?
                </h3>

                <div className="space-y-3">
                {tickets.map((ticket, index) => (
                    <div
                    key={index}
                    className="grid items-end gap-3 sm:grid-cols-[1fr_180px_auto]"
                    >
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                        Ticket Name
                        </label>
                        <input
                        type="text"
                        value={ticket.name}
                        onChange={(e) =>
                            handleUpdateTicket(index, "name", e.target.value)
                        }
                        placeholder="Ticket Name e.g. General Admission"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                        Ticket Price (RM)
                        </label>
                        <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={ticket.price}
                        onChange={(e) =>
                            handleUpdateTicket(index, "price", e.target.value)
                        }
                        placeholder="0.00"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                        />
                    </div>

                    <div className="flex items-center gap-2 pb-1">
                        {index === tickets.length - 1 && (
                        <button
                            type="button"
                            onClick={handleAddTicket}
                            title="Add another ticket tier"
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-sm font-bold hover:border-[#C6A0D4]"
                        >
                            +
                        </button>
                        )}
                        {tickets.length > 1 && (
                        <button
                            type="button"
                            onClick={() => handleRemoveTicket(index)}
                            className="rounded-lg px-2 py-1 text-xs text-red-300 hover:bg-red-500/10"
                        >
                            Remove
                        </button>
                        )}
                    </div>
                    </div>
                ))}
                </div>
            </section>
            )}

            {/* Capacity & Publish Status */}
            <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-2">
            <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Total Seat Capacity
                </label>
                <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                />
            </div>

            <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                Visibility Status
                </label>
                <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-[#C6A0D4] focus:outline-none"
                >
                <option value="published">Published (Live on /events)</option>
                <option value="draft">Draft (Save for later)</option>
                </select>
            </div>
            </section>
        </div>
        )}

        {stepError && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            {stepError}
        </p>
        )}

        {/* Bottom Back / Continue / Submit Bar */}
        <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-6">
        {step > 2 ? (
            <button
            type="button"
            onClick={() => {
                setStepError("");
                setStep((prev) => prev - 1);
            }}
            className="rounded-xl border border-[#B55DD5] py-3 text-sm font-semibold text-[#C6A0D4] transition hover:bg-[#B55DD5]/10"
            >
            Back
            </button>
        ) : (
            <Link
            href="/organiser"
            className="rounded-xl border border-[#B55DD5] py-3 text-center text-sm font-semibold text-[#C6A0D4] transition hover:bg-[#B55DD5]/10"
            >
            Back
            </Link>
        )}

        {step < 4 ? (
            <button
            type="button"
            onClick={validateAndNext}
            className="rounded-xl bg-[#B55DD5] py-3 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C]"
            >
            Continue
            </button>
        ) : (
            <button
            type="button"
            disabled={submitting}
            onClick={handleFinalSubmit}
            className="rounded-xl bg-[#B55DD5] py-3 text-sm font-semibold text-white transition hover:bg-[#C6A0D4] hover:text-[#0A0A0C] disabled:opacity-50"
            >
            {submitting ? "Saving..." : submitLabel}
            </button>
        )}
        </div>
    </div>
    </div>
);
}