"use client";
import { useEffect, useId, useMemo, useRef } from "react";

/** Keep in step with .wheel-item in globals.css. */
const ROW_PX = 44;

/** "08" → "8 am", "13" → "1 pm", "00" → "12 am". The value stays a 24-hour "HH". */
function hourLabel(hh: string) {
  const h = Number(hh);
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;
}

/** One scrolling column. It settles on whichever row stops in the middle. */
function Wheel({ label, values, value, onChange, format }: { label: string; values: string[]; value: string; onChange: (v: string) => void; format?: (v: string) => string }) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const placed = useRef(false);

  // Follow the value when it changes from outside, such as a click or a new date.
  useEffect(() => {
    const el = list.current;
    const i = values.indexOf(value);
    if (!el || i < 0) return;
    if (Math.round(el.scrollTop / ROW_PX) !== i) {
      const animate = placed.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ top: i * ROW_PX, behavior: animate ? "smooth" : "instant" });
    }
    placed.current = true;
  }, [value, values]);

  useEffect(() => () => clearTimeout(settle.current), [value, values]);

  function onScroll() {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = list.current;
      if (!el) return;
      const i = Math.min(values.length - 1, Math.max(0, Math.round(el.scrollTop / ROW_PX)));
      if (values[i] && values[i] !== value) onChange(values[i]!);
    }, 120);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = values[values.indexOf(value) + step];
    if (next) onChange(next);
  }

  return (
    <div ref={list} className="wheel" role="listbox" aria-label={label} aria-activedescendant={`${id}-${value}`} tabIndex={0} onScroll={onScroll} onKeyDown={onKeyDown}>
      {values.map((v) => (
        <div key={v} id={`${id}-${v}`} role="option" aria-selected={v === value} className={`wheel-item${v === value ? " on" : ""}`} onClick={() => onChange(v)}>
          {format ? format(v) : v}
        </div>
      ))}
    </div>
  );
}

type TimeWheelProps = { slots: string[]; value: string; onChange: (slot: string) => void; clock24?: boolean };

export function slotLabel(slot: string) {
  const hour = Number(slot.slice(0, 2));
  return `${hour % 12 || 12}:${slot.slice(3)} ${hour < 12 ? "AM" : "PM"}`;
}

/** Hour and minute wheels. Both clock styles return IST values in 24-hour HH:mm format. */
export function TimeWheel({ slots, value, onChange, clock24 }: TimeWheelProps) {
  const hours = useMemo(() => [...new Set(slots.map((s) => s.slice(0, 2)))], [slots]);
  const hour = value.slice(0, 2);
  const minutes = useMemo(() => slots.filter((s) => s.startsWith(`${hour}:`)).map((s) => s.slice(3)), [slots, hour]);

  function pickHour(h: string) {
    const sameMinute = `${h}:${value.slice(3)}`;
    onChange(slots.includes(sameMinute) ? sameMinute : slots.find((s) => s.startsWith(`${h}:`))!);
  }

  return (
    <div className="time-wheel">
      <div className="time-wheel-band" aria-hidden="true" />
      <Wheel label="Hour" values={hours} value={hour} onChange={pickHour} format={clock24 ? undefined : hourLabel} />
      <span className="time-wheel-colon" aria-hidden="true">:</span>
      <Wheel label="Minute" values={minutes} value={value.slice(3)} onChange={(m) => onChange(`${hour}:${m}`)} />
    </div>
  );
}
