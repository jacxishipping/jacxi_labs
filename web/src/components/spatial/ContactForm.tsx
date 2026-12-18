"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { Copy, Mail } from "lucide-react";

const CONTACT_EMAIL = "jacxishipping@gmail.com";

export function ContactForm() {
  const [copyMessage, setCopyMessage] = useState("");

  async function copyEmail() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopyMessage("Email address copied.");
    } catch {
      setCopyMessage("Copy is unavailable here. Select the email address or use the email link.");
    }
  }

  function preventSubmission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <>
      <p className="contact-delivery-note" role="status">
        Email delivery is unavailable. Form submissions are not sent or stored; use the direct email option below instead.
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
        These fields are for display only and are disabled; nothing typed here can be submitted. The email link opens a draft in your mail app, and anything you send is handled by your email provider. Please leave out passwords, API keys, and other secrets.
      </p>
      <form className="contact-form" onSubmit={preventSubmission} aria-describedby="contact-privacy">
        <div className="contact-fields">
          <label className="field"><span>Name</span><input name="name" autoComplete="name" placeholder="Your name" disabled /></label>
          <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" placeholder="you@company.com" disabled /></label>
          <label className="field"><span>Company</span><input name="company" autoComplete="organization" placeholder="Company or team" disabled /></label>
          <label className="field field-wide"><span>Project description</span><textarea name="project" rows={4} placeholder="What are you trying to make possible? Include the context and constraints that matter." disabled /></label>
        </div>
        <div className="contact-submit-row">
          <button className="send-button" type="submit" disabled aria-describedby="contact-privacy">
            Form unavailable
          </button>
          <p className="form-feedback" role="status">No form delivery is configured.</p>
        </div>
      </form>
    </>
  );
}
