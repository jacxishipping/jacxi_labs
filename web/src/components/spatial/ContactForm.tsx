"use client";

import type { FocusEvent, FormEvent } from "react";
import { useState } from "react";
import { Copy, Mail, Send } from "lucide-react";
import { useJXIAStore } from "@/store/jxiaStore";

const CONTACT_EMAIL = "jacxishipping@gmail.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Values = { name: string; email: string; company: string; project: string };

const initialValues: Values = { name: "", email: "", company: "", project: "" };

export function ContactForm() {
  const [values, setValues] = useState<Values>(initialValues);
  const [copyMessage, setCopyMessage] = useState("");
  const [formMessage, setFormMessage] = useState("");

  function update(field: keyof Values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function copyEmail() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyMessage("Email address copied.");
    } catch {
      setCopyMessage("Copy is unavailable here. Select the email address or use the email link.");
    }
  }

  function startListening() {
    useJXIAStore.getState().transition("LISTENING", { message: "Listening. Tell me about the work." });
  }

  function stopListening(event: FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      useJXIAStore.getState().transition("IDLE", { force: true });
    }
  }

  function composeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = values.name.trim();
    const email = values.email.trim();
    const company = values.company.trim();
    const project = values.project.trim();

    if (name.length < 2) {
      setFormMessage("Please add your name (at least 2 characters).");
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setFormMessage("Please add a valid email address so a reply can reach you.");
      return;
    }
    if (project.length < 20) {
      setFormMessage("Please describe the project in at least 20 characters.");
      return;
    }

    const subject = `Project inquiry from ${name}`;
    const body = [
      "New project inquiry from the jacxiLabs website",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      company ? `Company: ${company}` : "",
      "",
      "Project description:",
      project,
    ].filter(Boolean).join("\n");

    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setFormMessage("Opening your email app with a draft. This site does not send or store the message.");
  }

  return (
    <>
      <p className="contact-delivery-note" role="status">
        Direct email is the delivery path: the form below composes a draft in your own mail app; this site does not transmit or store submissions.
      </p>
      <div className="contact-email-actions">
        <a className="contact-email-primary" href={`mailto:${CONTACT_EMAIL}`}>
          <Mail size={17} aria-hidden="true" /> Email jacxishipping@gmail.com
        </a>
        <button className="contact-copy-button" type="button" onClick={copyEmail}>
          <Copy size={16} aria-hidden="true" /> Copy address
        </button>
        <span className="contact-copy-feedback" role="status" aria-live="polite" aria-atomic="true">{copyMessage}</span>
      </div>
      <p className="contact-privacy" id="contact-privacy">
        Your mail app handles the message once it opens. Please leave out passwords, API keys, and other secrets.
      </p>
      <form className="contact-form" onSubmit={composeEmail} onFocusCapture={startListening} onBlurCapture={stopListening} aria-describedby="contact-privacy contact-form-feedback">
        <div className="contact-fields">
          <label className="field"><span>Name</span><input name="name" autoComplete="name" placeholder="Your name" required value={values.name} onChange={(event) => update("name", event.target.value)} /></label>
          <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" placeholder="you@company.com" required value={values.email} onChange={(event) => update("email", event.target.value)} /></label>
          <label className="field"><span>Company <small>(optional)</small></span><input name="company" autoComplete="organization" placeholder="Company or team" value={values.company} onChange={(event) => update("company", event.target.value)} /></label>
          <label className="field field-wide"><span>Project description</span><textarea name="project" rows={4} placeholder="What are you trying to make possible? Include the context and constraints that matter." required value={values.project} onChange={(event) => update("project", event.target.value)} /></label>
        </div>
        <div className="contact-submit-row">
          <button className="send-button" type="submit">
            Compose email <Send size={14} aria-hidden="true" />
          </button>
          <p className="form-feedback" id="contact-form-feedback" role="status" aria-live="polite">{formMessage}</p>
        </div>
      </form>
    </>
  );
}
