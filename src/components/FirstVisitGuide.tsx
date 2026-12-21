"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./FirstVisitGuide.module.css";

const SEEN_KEY = "srijan-guide-seen";
const steps = [
  {
    target: '[data-tour="join"] a',
    title: "How will you use Srijan?",
    instruction: "Choose Join as creator to offer your services, or Join as brand to hire creators for your business.",
  },
  {
    target: '.glass-hero nav a[href="/book"]',
    title: "Book a service",
    instruction: "Pick a service, check the fixed price and choose a time. You only pay once a creator accepts.",
  },
  {
    target: '.glass-hero nav a[href="/creators"]',
    title: "Explore",
    instruction: "Search by name, style or skill. Open a creator’s profile to see their work, prices and availability.",
  },
  {
    target: '.glass-hero nav a[href="/brands"]',
    title: "For brands",
    instruction: "Plan a campaign and book a free call with our team. For help with a booking, use the support button at the bottom right.",
  },
];

const help = {
  target: ".help-fab",
  title: "Need help?",
  instruction: "Tap this button to send our team a question about a booking, campaign or your account.",
};

function firstVisit() {
  // Record the start so even a refresh during the tour won't restart it.
  try {
    if (localStorage.getItem(SEEN_KEY)) return false;
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    if (document.cookie.split("; ").includes(`${SEEN_KEY}=1`)) return false;
    document.cookie = `${SEEN_KEY}=1; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
  return true;
}

export function FirstVisitGuide() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: number;
    function schedule() {
      timer = window.setTimeout(() => {
        if (firstVisit()) setVisible(true);
      }, 1000);
    }
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      window.clearTimeout(timer);
    };
  }, []);

  return visible ? <Tour onDismiss={() => setVisible(false)} /> : null;
}

function Tour({ onDismiss }: { onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  const last = index === steps.length - 1;
  const step = last && mobile ? help : steps[index];

  useLayoutEffect(() => {
    const guide = dialog.current!;
    guide.showModal();
    const media = window.matchMedia("(max-width: 639px)");
    const resize = () => setMobile(media.matches);
    media.addEventListener("change", resize);
    window.addEventListener("pagehide", onDismiss);
    return () => {
      media.removeEventListener("change", resize);
      window.removeEventListener("pagehide", onDismiss);
      guide.close();
    };
  }, [onDismiss]);

  useLayoutEffect(() => {
    const guide = dialog.current!;
    let frame: number;
    let previous = "";
    // The glass layer moves via matrix3d and replaces the initial HTML links.
    // Follow the actual link boxes, including both buttons if they wrap.
    function position() {
      frame = requestAnimationFrame(position);
      const boxes = Array.from(document.querySelectorAll(step.target), el => el.getBoundingClientRect());
      if (!boxes.length) return;
      const x = Math.floor(Math.min(...boxes.map(b => b.left))) - 5;
      const y = Math.floor(Math.min(...boxes.map(b => b.top))) - 5;
      const right = Math.ceil(Math.max(...boxes.map(b => b.right))) + 5;
      const bottom = Math.ceil(Math.max(...boxes.map(b => b.bottom))) + 5;
      const { clientWidth: width, clientHeight: height } = guide;
      const key = [x, y, right, bottom, width, height].join(",");
      if (key === previous) return;
      previous = key;

      if (y < 4 || bottom > height - 4) {
        window.scrollBy({ top: y < 4 ? y - 16 : bottom - height + 16, behavior: "instant" });
      }

      const above = y > height - bottom;
      const center = (x + right) / 2;
      const half = Math.min(180, width / 2 - 12);
      const middle = Math.max(half + 12, Math.min(center, width - half - 12));
      guide.dataset.side = above ? "above" : "below";
      const vars = {
        x, y, w: right - x, h: bottom - y,
        middle, arrow: center - middle,
        offset: (above ? height - y : bottom) + 16,
      };
      for (const [name, value] of Object.entries(vars)) guide.style.setProperty(`--${name}`, `${value}px`);
    }
    position();
    return () => cancelAnimationFrame(frame);
  }, [step]);

  return (
    <dialog ref={dialog} className={styles.guide} aria-label="Srijan tour" aria-describedby="tour-copy" onCancel={onDismiss}>
      <div className={styles.spotlight} aria-hidden="true" />
      <div className={styles.tooltip}>
        <div className={styles.card}>
          <div className={styles.progress} aria-hidden="true">
            {steps.map(({ target }, i) => <span key={target} data-filled={i <= index} />)}
          </div>
          <div id="tour-copy" aria-live="polite" aria-atomic="true">
            <span className="sr-only">Step {index + 1} of {steps.length}</span>
            <h2>{step.title}</h2>
            <p>{step.instruction}</p>
          </div>
          <div className={styles.controls}>
            <button type="button" onClick={index === 0 ? onDismiss : () => setIndex(index - 1)}>
              {index === 0 ? "Skip tour" : "Back"}
            </button>
            {last ? (
              <Link href="/creators" className="btn btn-primary" onNavigate={onDismiss}>Start Exploring</Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setIndex(index + 1)}>
                Next ({index + 1}/{steps.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
