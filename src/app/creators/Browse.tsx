"use client";
import { Suspense, use, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { SERVICES, STATES } from "@/lib/domain/config";
import { filterCreators, type DirectoryFilters } from "@/lib/domain/directory";
import type { CreatorPublic } from "@/lib/domain/views";
import { CreatorCard, FormSkeleton, LaunchSticker } from "@/components/ui";

type Directory = Promise<CreatorPublic[]>;

export function Browse({ initial }: { initial: Directory }) {
  const params = useSearchParams();
  const [service, setService] = useState(params.get("service") ?? "");
  const [state, setState] = useState("");
  const [available, setAvailable] = useState(false);
  const [q, setQ] = useState("");
  const title = SERVICES.find((s) => s.key === service)?.label ?? "All creators";

  return (
    <>
      <div className="row between">
        <h2 className="browse-heading" aria-live="polite">
          {title}
        </h2>
        <Link href="/book" className="btn btn-accent">
          Book a service
        </Link>
      </div>
      <LaunchSticker />
      <div className="card stack">
        <div className="field">
          <label htmlFor="q">Search</label>
          <input id="q" className="input" type="search" placeholder="Name, style or skill" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips" role="group" aria-label="Service">
          <button className={`chip${service === "" ? " on" : ""}`} onClick={() => setService("")}>
            All
          </button>
          {SERVICES.map((s) => (
            <button key={s.key} className={`chip${service === s.key ? " on" : ""}`} onClick={() => setService(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="row">
          <Suspense fallback={null}>
            <StateFilter initial={initial} state={state} onChange={setState} />
          </Suspense>
          <label className="check" style={{ alignSelf: "flex-end" }}>
            <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
            Online now
          </label>
        </div>
      </div>
      <Suspense fallback={<FormSkeleton rows={2} label="Loading creators" />}>
        <Results initial={initial} filters={{ service, state, available, q }} />
      </Suspense>
    </>
  );
}

function StateFilter({ initial, state, onChange }: { initial: Directory; state: string; onChange: (state: string) => void }) {
  const listed = new Set(use(initial).map((c) => c.stateId));
  const states = STATES.filter((s) => listed.has(s.id));
  if (!states.length) return null;
  return (
    <div className="field" style={{ minWidth: 200 }}>
      <label htmlFor="state">State</label>
      <select id="state" className="select" value={state} onChange={(e) => onChange(e.target.value)}>
        <option value="">All India</option>
        {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
  );
}

function Results({ initial, filters }: { initial: Directory; filters: DirectoryFilters }) {
  const list = filterCreators(use(initial), filters);
  if (!list.length) {
    const filtered = filters.service || filters.state || filters.available || filters.q.trim();
    return <p className="muted">{filtered ? "No creators match these filters yet." : "No creators are listed yet."}</p>;
  }
  return (
    <div className="grid">
      {list.map((c) => <CreatorCard key={c.id} c={c} />)}
    </div>
  );
}
