"use client";
import { useEffect, useMemo, useState } from "react";
import { call, serverNow, useAction, useTick } from "@/lib/client/api";
import { ErrorNote, FormSkeleton } from "@/components/ui";
import CodeSlots, { isCodeError } from "@/components/CodeSlots";
import { istInputValue, when } from "@/lib/client/format";
import { useSession } from "@/components/Session";
import Link from "next/link";
import { CALL_DAYS_AHEAD, DAY, STATES } from "@/lib/domain/config";
import { slotLabel, TimeWheel } from "@/components/TimeWheel";
import { callTimes, callWindow } from "./callTimes";
import styles from "./CallPicker.module.css";

const GOALS = ["Product launch", "Brand awareness", "Store footfall", "Online sales", "App installs", "Event promotion"];
/**
 * Where a brand's customers are.
 *
 * This was the eight North East states and "Pan-India", from when Srijan was six cities in two of
 * them. Creators now sign up from any state, so a brand that sells in Pune had to answer the
 * question wrongly. The chips are the two answers most brands give; any state can be added to
 * them, and `PAN` is exclusive because "everywhere" and "these three states" are different briefs.
 */
const PAN = "Pan-India";
const NORTH_EAST = "All 8 NE states";
/** `campaigns.ts` allows 10, and enforces it server-side. This is the same limit, said early. */
const MAX_REGIONS = 10;
const BUDGETS = ["₹1 – 3 lakh", "₹3 – 10 lakh", "₹10 lakh +", "Not sure yet"];

const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function CallCalendar({ min, max, value, onChange }: { min: string; max: string; value: string; onChange: (day: string) => void }) {
  // The dates already represent IST days. Use UTC for calendar arithmetic in every browser.
  const [view, setView] = useState(value.slice(0, 7));
  const month = view < min.slice(0, 7) ? min.slice(0, 7) : view;
  const first = new Date(`${month}-01`);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  function moveMonth(step: number) {
    const next = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + step, 1));
    setView(next.toISOString().slice(0, 7));
  }

  return (
    <div role="group" aria-label="Call date">
      <div className={styles.months}>
        <button type="button" aria-label="Previous month" disabled={min.startsWith(month)} onClick={() => moveMonth(-1)}>‹</button>
        <strong aria-live="polite">{monthLabel.format(first)}</strong>
        <button type="button" aria-label="Next month" disabled={max.startsWith(month)} onClick={() => moveMonth(1)}>›</button>
      </div>
      <div className={styles.calendar}>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} aria-hidden="true">{day}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
          return (
            <button
              key={day}
              type="button"
              style={i === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
              disabled={day < min || day > max}
              aria-label={dateLabel.format(new Date(day))}
              aria-pressed={day === value}
              onClick={() => onChange(day)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Reminder({ id, text }: { id: string; text: string }) {
  return text ? <p id={`${id}-reminder`} className="field-reminder">{text}</p> : null;
}

export function BrandCallForm() {
  const { loading } = useSession();
  // Wait for the browser clock and saved contact details before choosing defaults.
  return loading ? <FormSkeleton rows={3} label="Loading the call booking form" /> : <CallFields />;
}

function CallFields() {
  const { session, refresh } = useSession();
  const signedIn = !!session?.user;
  const now = useTick(15_000);
  const { start, end } = callWindow(now);
  const [form, setForm] = useState({
    brandName: "",
    contactName: session?.user?.role === "client" ? session.user.name : "",
    email: session?.user?.email ?? "",
    phone: session?.user?.phone ?? "",
    goal: GOALS[0]!,
    regions: [NORTH_EAST],
    budgetRange: BUDGETS[1]!,
    day: istInputValue(now + DAY).slice(0, 10),
    slot: "14:30",
    callMode: "video" as "video" | "phone" | "office",
  });
  const slots = useMemo(() => callTimes(form.day, start, end), [form.day, start, end]);
  function chooseDay(day: string) {
    const times = callTimes(day, start, end);
    if (!times.length) return;
    const slot = times.includes(form.slot) ? form.slot : day === start.slice(0, 10) ? times[0] : times[times.length - 1];
    setForm((f) => ({ ...f, day, slot }));
  }
  const [done, setDone] = useState<{ code: string; callAt: number } | null>(null);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  // Reminders stay hidden until someone tries to book (or asks for a code with no email).
  const [remind, setRemind] = useState(false);
  const [remindEmail, setRemindEmail] = useState(false);
  const { busy, error, setError, run } = useAction();
  useEffect(() => {
    if (done) document.getElementById("call-confirmation")?.focus();
  }, [done]);
  const set =<K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const blank = {
    brand: form.brandName.trim() ? "" : "Please enter your brand or company name.",
    cname: form.contactName.trim() ? "" : "Please enter your name.",
    email: form.email.trim() ? "" : "Please enter your work email.",
    phone: form.phone.trim() ? "" : "Please enter your mobile number.",
    otp: signedIn || otp.trim() ? "" : otpSent ? "Please enter the 6-digit code we emailed you." : "Verify your email first. Tap Send code above, then enter the 6-digit code here.",
  };
  type Box = keyof typeof blank;
  const firstBlank = (Object.keys(blank) as Box[]).find((k) => blank[k]);
  const reminder = (k: Box) => (remind || (k === "email" && remindEmail) ? blank[k] : "");
  const box = (k: Box, cls = "input") => ({
    className: reminder(k) ? `${cls} invalid` : cls,
    "aria-invalid": !!reminder(k),
    "aria-describedby": reminder(k) ? `${k}-reminder` : undefined,
  });

  function showBox(id: string) {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  }

  async function sendCode() {
    if (blank.email) {
      setRemindEmail(true);
      showBox("email");
      return;
    }
    if (await run(() => call("/api/session/otp", { email: form.email }))) setOtpSent(true);
  }

  async function submit() {
    if (firstBlank) {
      setError(null);
      setRemind(true);
      // Before a code is sent the code box is locked, so point at the button that sends one.
      showBox(firstBlank === "otp" && !otpSent ? "send-code" : firstBlank);
      return;
    }
    const callAt = `${form.day}T${form.slot}`;
    const limits = callWindow(serverNow());
    if (callAt < limits.start || callAt > limits.end) {
      setError("That time is no longer available. Please pick a new time.");
      return;
    }
    const r = await run(() =>
      call<{ code: string; callAt: number }>("/api/campaigns", {
        brandName: form.brandName,
        contactName: form.contactName,
        email: form.email,
        phone: form.phone,
        goal: form.goal,
        regions: form.regions,
        budgetRange: form.budgetRange,
        callAt,
        callMode: form.callMode,
        ...(signedIn ? {} : { code: otp }),
      }),
    );
    if (r) {
      setDone(r);
      if (!signedIn) void refresh();
    }
  }

  if (done)
    return (
      <div className="card stack" id="call-confirmation" tabIndex={-1}>
        <h2>Call booked</h2>
        <p>
          {form.callMode === "office" ? "Office visit" : form.callMode === "video" ? "Video call" : "Phone call"} on <b>{when(done.callAt)} IST</b>. Reference <b>{done.code}</b>.
        </p>
        <p className="muted small">After your meeting, the team will share a proposal and creator shortlist within 3 working days.</p>
        {(!session?.user || session.user.role === "client") && (
          <p className="small">Follow your request any time in <Link href="/bookings">My bookings</Link>.</p>
        )}
      </div>
    );

  return (
    <>
      <section className="card stack">
        <h2>About your brand</h2>
        <div className="field">
          <label htmlFor="brand">Brand or company name</label>
          <input id="brand" {...box("brand")} value={form.brandName} onChange={(e) => set("brandName", e.target.value)} />
          <Reminder id="brand" text={reminder("brand")} />
        </div>
        <div className="field">
          <label htmlFor="cname">Your name</label>
          <input id="cname" {...box("cname")} value={form.contactName} onChange={(e) => set("contactName", e.target.value)} />
          <Reminder id="cname" text={reminder("cname")} />
        </div>
        <div className="row contact-row">
          <div className="field grow">
            <label htmlFor="email">Work email</label>
            {signedIn ? (
              <input id="email" {...box("email")} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            ) : (
              <div className="row">
                <input id="email" {...box("email", "input grow")} type="email" autoComplete="email" placeholder="you@brand.com" value={form.email} onChange={(e) => { set("email", e.target.value); setOtpSent(false); setOtp(""); }} />
                <button id="send-code" className="btn btn-sm" disabled={busy} onClick={sendCode}>
                  {otpSent ? "Resend code" : "Send code"}
                </button>
              </div>
            )}
            <Reminder id="email" text={reminder("email")} />
          </div>
          <div className="field grow">
            <label htmlFor="phone">Mobile number</label>
            <input id="phone" {...box("phone")} type="tel" autoComplete="tel" placeholder="+91" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            <Reminder id="phone" text={reminder("phone")} />
          </div>
        </div>
        {!signedIn && (otpSent || remind) && (
          <div className="field code-field">
            <label htmlFor="otp">{otpSent ? "Code sent to your email" : "Email verification code"}</label>
            <CodeSlots
              id="otp"
              ariaLabel="6-digit email verification code"
              value={otp}
              disabled={!otpSent}
              // Red for an unanswered reminder as well as a rejected code; a rejected one
              // also drains the slots and clears itself, and the next digit typed drops both.
              status={reminder("otp") || isCodeError(error) ? "error" : "idle"}
              describedBy={reminder("otp") ? "otp-reminder" : undefined}
              onChange={(c) => {
                setOtp(c);
                if (c && error) setError(null);
              }}
            />
            <Reminder id="otp" text={reminder("otp")} />
          </div>
        )}
        {!signedIn && (
          <p className="small muted">
            We email you a code to verify your address and create your brand account with it. Already have one? <Link href="/login?next=/brands">Sign in</Link>.
          </p>
        )}
      </section>

      <section className="card stack">
        <h2>Campaign</h2>
        <span className="label">Goal</span>
        <div className="chips" role="group" aria-label="Goal">
          {GOALS.map((g) => (
            <button key={g} className={`chip${form.goal === g ? " on-violet" : ""}`} onClick={() => set("goal", g)}>
              {g}
            </button>
          ))}
        </div>
        <span className="label">Where are your customers?</span>
        <div className="chips" role="group" aria-label="Regions">
          {[PAN, NORTH_EAST].map((r) => {
            const on = form.regions.includes(r);
            // Either broad answer replaces whatever else was picked: they are not a longer list.
            return (
              <button key={r} aria-pressed={on} className={`chip${on ? " on-violet" : ""}`} onClick={() => set("regions", on ? [] : [r])}>
                {r}
              </button>
            );
          })}
          {form.regions
            .filter((r) => r !== PAN && r !== NORTH_EAST)
            .map((r) => (
              <button key={r} aria-pressed className="chip on-violet" aria-label={`${r} — remove`} onClick={() => set("regions", form.regions.filter((x) => x !== r))}>
                {r} ×
              </button>
            ))}
        </div>
        <div className="field" style={{ maxWidth: 260 }}>
          <label htmlFor="region-add">Or name the states</label>
          <select
            id="region-add"
            className="select"
            value=""
            disabled={form.regions.filter((r) => r !== PAN && r !== NORTH_EAST).length >= MAX_REGIONS}
            onChange={(e) => {
              const picked = e.target.value;
              if (!picked) return;
              // Naming a state is a narrower answer than either chip, so it clears them.
              set("regions", [...form.regions.filter((r) => r !== PAN && r !== NORTH_EAST), picked]);
            }}
          >
            <option value="">Add a state…</option>
            {STATES.filter((st) => !form.regions.includes(st.name)).map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="budget">Budget</label>
          <select id="budget" className="select" value={form.budgetRange} onChange={(e) => set("budgetRange", e.target.value)}>
            {BUDGETS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="card stack">
        <h2>Pick a time for the call</h2>
        <p className="small muted">Choose any future time within the next {CALL_DAYS_AHEAD} days.</p>
        <div className={styles.picker}>
          <CallCalendar min={start.slice(0, 10)} max={end.slice(0, 10)} value={form.day} onChange={chooseDay} />
          <div className={styles.time}>
            <strong>Call time (IST)</strong>
            {slots.length > 0 && <TimeWheel slots={slots} value={form.slot} onChange={(slot) => set("slot", slot)} clock24 />}
            <span className="hint">Scroll or tap · 24-hour clock</span>
          </div>
        </div>
        <p className={styles.selection} aria-live="polite" aria-atomic="true">
          {slots.includes(form.slot) ? `${dateLabel.format(new Date(form.day))} · ${slotLabel(form.slot)} IST` : "Please choose a new date or time."}
        </p>
        <div className="chips" role="group" aria-label="Call type">
          {(["video", "phone", "office"] as const).map((m) => (
            <button key={m} aria-pressed={form.callMode === m} className={`chip${form.callMode === m ? " on" : ""}`} onClick={() => set("callMode", m)}>
              {m === "video" ? "Video call" : m === "phone" ? "Phone" : "Office visit"}
            </button>
          ))}
        </div>
      </section>

      <ErrorNote error={error ?? (remind && firstBlank ? (firstBlank === "otp" ? "Please verify your email with the code before booking your call." : "Please fill in the boxes marked in red.") : null)} />
      <button className="btn btn-violet btn-lg btn-block" disabled={busy} onClick={submit}>
        Book strategy call
      </button>
    </>
  );
}
