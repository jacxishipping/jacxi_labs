"use client";

import { FormEvent, useState } from "react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = (await response.json()) as { accepted?: boolean; error?: string };
      if (!response.ok || !result.accepted) {
        throw new Error(result.error ?? "The message could not be delivered.");
      }
      setState("sent");
      setMessage("Your note was delivered. Thank you for getting in touch.");
      form.reset();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "The message could not be delivered. Please try again.");
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="contact-fields">
        <label className="field"><span>Name</span><input name="name" autoComplete="name" required minLength={2} maxLength={120} placeholder="Your name" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" /></label>
        <label className="field"><span>Company</span><input name="company" autoComplete="organization" required minLength={1} maxLength={160} placeholder="Company or team" /></label>
        <label className="field field-wide"><span>Project description</span><textarea name="project" required minLength={20} maxLength={5000} rows={4} placeholder="What are you trying to make possible? Include the context and constraints that matter." /></label>
      </div>
      <div className="contact-submit-row">
        <button className="send-button" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : state === "sent" ? "Sent" : "Send inquiry"}<span aria-hidden="true">↗</span>
        </button>
        <p className={`form-feedback ${state}`} role="status" aria-live="polite">{message}</p>
      </div>
    </form>
  );
}
