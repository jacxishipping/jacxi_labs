"use client";

import { FormEvent, useEffect, useState } from "react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [deliveryConfigured, setDeliveryConfigured] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/contact", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result: { deliveryConfigured?: boolean } | null) => {
        if (active) setDeliveryConfigured(result?.deliveryConfigured === true);
      })
      .catch(() => {
        if (active) setDeliveryConfigured(false);
      });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || !deliveryConfigured) return;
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
    <>
      <p className={`contact-delivery-note ${deliveryConfigured ? "ready" : "unavailable"}`} role="status">
        {deliveryConfigured ? (
          "Email delivery is connected. You can send an inquiry below."
        ) : (
          <>Email delivery is not configured; submissions are not sent. For now, email <a href="mailto:jacxishipping@gmail.com">jacxishipping@gmail.com</a>.</>
        )}
      </p>
      <form className="contact-form" onSubmit={submit}>
        <div className="contact-fields">
          <label className="field"><span>Name</span><input name="name" autoComplete="name" required minLength={2} maxLength={120} placeholder="Your name" disabled={!deliveryConfigured} /></label>
          <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@company.com" disabled={!deliveryConfigured} /></label>
          <label className="field"><span>Company</span><input name="company" autoComplete="organization" required minLength={1} maxLength={160} placeholder="Company or team" disabled={!deliveryConfigured} /></label>
          <label className="field field-wide"><span>Project description</span><textarea name="project" required minLength={20} maxLength={5000} rows={4} placeholder="What are you trying to make possible? Include the context and constraints that matter." disabled={!deliveryConfigured} /></label>
        </div>
        <div className="contact-submit-row">
          <button className="send-button" type="submit" disabled={!deliveryConfigured || state === "sending"}>
            {state === "sending" ? "Sending…" : state === "sent" ? "Sent" : "Send inquiry"}<span aria-hidden="true">↗</span>
          </button>
          <p className={`form-feedback ${state}`} role="status" aria-live="polite">{message}</p>
        </div>
      </form>
    </>
  );
}
