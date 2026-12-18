"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

type PathLink = { href: string; label: string };
type PathOption = { id: string; title: string; description: string; links: PathLink[] };

const paths: PathOption[] = [
  {
    id: "workflow",
    title: "Connect AI to a workflow",
    description: "Start with the service areas for agents, automation, and business workflows. AI Bridge is also relevant when AI assistants need policy-governed access to owner-authorized computers.",
    links: [
      { href: "/solutions#service-agentic-ai-systems", label: "Agentic AI systems" },
      { href: "/solutions#service-ai-automation", label: "AI automation" },
      { href: "/solutions#service-intelligent-business-workflows", label: "Intelligent business workflows" },
      { href: "/products#ai-bridge", label: "AI Bridge product and status" },
    ],
  },
  {
    id: "application",
    title: "Build an AI-powered experience",
    description: "Explore the application and multimodal service areas for product experiences that use AI capabilities.",
    links: [
      { href: "/solutions#service-ai-powered-applications", label: "AI-powered applications" },
      { href: "/solutions#service-multimodal-ai-systems", label: "Multimodal AI systems" },
    ],
  },
  {
    id: "compute",
    title: "Explore CPU-based compute or inference",
    description: "Review custom AI infrastructure and JX-VGPU. JX-VGPU is a pre-release backed by CPU cores and system RAM, not a physical GPU.",
    links: [
      { href: "/solutions#service-custom-ai-infrastructure", label: "Custom AI infrastructure" },
      { href: "/products#jx-vgpu", label: "JX-VGPU purpose, status, and downloads" },
    ],
  },
  {
    id: "conversation",
    title: "Talk through an idea",
    description: "Share the task, people, and constraints involved. Direct email and the mailto composer are available; nothing is stored by this site.",
    links: [{ href: "/contact", label: "Contact jacxiLabs" }],
  },
];

export function ChoosePath() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const activePath = paths.find((path) => path.id === selected);

  return (
    <section className="pathfinder" id="choose-your-path" aria-labelledby="pathfinder-title">
      <div className="pathfinder-heading">
        <div>
          <p className="pathfinder-kicker">OPTIONAL / STARTING POINT</p>
          <h2 id="pathfinder-title">Not sure where to start?</h2>
          <p>Choose what you are trying to do to see the most relevant service or product pages.</p>
        </div>
        <button className="pathfinder-toggle" type="button" aria-expanded={open} aria-controls="pathfinder-controls" onClick={() => setOpen((value) => !value)}>
          {open ? "Close" : "Choose a path"}<ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div className="pathfinder-controls" id="pathfinder-controls">
          <fieldset>
            <legend>What are you looking to do?</legend>
            <div className="pathfinder-options">
              {paths.map((path) => (
                <button
                  key={path.id}
                  className={`pathfinder-option ${selected === path.id ? "is-selected" : ""}`}
                  type="button"
                  aria-pressed={selected === path.id}
                  onClick={() => setSelected(path.id)}
                >
                  {path.title}<ArrowUpRight size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>
          {activePath && (
            <div className="pathfinder-result" role="status" aria-live="polite" aria-atomic="true">
              <p>{activePath.description}</p>
              <ul>
                {activePath.links.map((link) => <li key={link.href}><Link href={link.href}>{link.label}<ArrowUpRight size={12} aria-hidden="true" /></Link></li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
