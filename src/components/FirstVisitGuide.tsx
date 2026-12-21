"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./FirstVisitGuide.module.css";

const SEEN_KEY = "srijan-guide-seen";
const steps = [
  {
    label: "Explore",
    href: "/creators",
    title: "Find a creator",
    instruction: "Search by name, style or skill. Turn on “Online now” to see who’s available, then open a profile to check their work and prices.",
  },
  {
    label: "Book a service",
    href: "/book",
    title: "Book at a fixed price",
    instruction: "Pick a service, choose a time and add your location for an on-site job. You’ll only be asked to pay after a creator accepts.",
  },
  {
    label: "For brands",
    href: "/brands",
    title: "Plan a campaign",
    instruction: "Choose your campaign goal and target regions, then book a free call. The Srijan team will help you shortlist creators and plan the work.",
  },
  {
    label: "Join as creator",
    href: "/join",
    title: "Offer your services",
    instruction: "Verify your email, list your skills and share your portfolio. Once your profile is approved, go online to receive job offers.",
  },
];

export function FirstVisitGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    // Count opening the guide, even if the visitor reloads or leaves mid-step.
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Some browsers disable local storage even when first-party cookies work.
      if (document.cookie.split("; ").includes(`${SEEN_KEY}=1`)) return;
      document.cookie = `${SEEN_KEY}=1; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const guide = dialog.current!;
    guide.showModal();
    // A page restored from the back/forward cache keeps its existing DOM.
    const hide = () => guide.close();
    window.addEventListener("pagehide", hide);
    return () => window.removeEventListener("pagehide", hide);
  }, [visible]);

  if (!visible) return null;
  const step = steps[index];
  const last = index === steps.length - 1;

  function close() {
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.guide}
      aria-label="Srijan quick guide"
      aria-describedby="guide-step"
      onClose={() => setVisible(false)}
    >
      <div className={styles.header}>
        <span>Quick guide · {index + 1} of {steps.length}</span>
        <button type="button" onClick={close}>Skip</button>
      </div>
      <div className={styles.progress} aria-hidden="true">
        {steps.map(({ href }, i) => (
          <span key={href} style={{ background: i <= index ? "var(--purple)" : "var(--line)" }} />
        ))}
      </div>
      <div id="guide-step" aria-live="polite" aria-atomic="true" className={styles.content}>
        <span className="sr-only">Step {index + 1} of {steps.length}</span>
        <h2>{step.title}</h2>
        <p>{step.instruction}</p>
        <Link key={step.href} href={step.href} className="btn btn-primary" onNavigate={close}>
          {step.label}
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 13 13 3M4 3h9v9" />
          </svg>
        </Link>
      </div>
      <div className={styles.controls}>
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
        <button type="button" className="btn" onClick={last ? close : () => setIndex(index + 1)}>
          {last ? "Done" : "Next"}
        </button>
      </div>
    </dialog>
  );
}
