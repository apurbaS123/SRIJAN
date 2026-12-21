import { Suspense } from "react";
import Link from "next/link";
import { Browse } from "./Browse";
import { publicCreators } from "@/lib/server/public";
import { SERVICES } from "@/lib/domain/config";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { Collapsible } from "@/components/Collapsible";
import { siteUrl } from "@/lib/server/env";

// Read fresh availability on each visit. Only the count and results wait for it.
export const dynamic = "force-dynamic";

async function CreatorCount({ creators }: { creators: ReturnType<typeof publicCreators> }) {
  const count = (await creators).length;
  return count ? `${count} verified ${count === 1 ? "creator" : "creators"}` : "Verified creators across India";
}

export default function CreatorsPage() {
  const creators = publicCreators();
  const services = SERVICES.map((s) => s.label).join(", ").toLowerCase();

  const base = siteUrl() || "https://srijanclub.in";

  return (
    <div className="container page section-purple">
      <JsonLd data={breadcrumbSchema(base, [{ name: "Home", path: "/" }, { name: "Creators", path: "/creators" }])} />
      <div className="row between">
        <h1>Creators on Srijan</h1>
        <Link href="/book" className="btn btn-accent">
          Book a service
        </Link>
      </div>
      <p className="muted">
        <Suspense fallback="Verified creators across India">
          <CreatorCount creators={creators} />
        </Suspense> — {services}.{" "}
        Search by name or skill, narrow by craft or by who is online right now, and pay only once your creator has accepted the job.
      </p>

      {/* The rest of what somebody needs to know, within reach of the list rather than above it. */}
      <Collapsible className="prose-fold-plain" label={<span className="small strong">What &ldquo;verified&rdquo; means here, and who sets the price</span>}>
        <p className="muted">
          Every profile here has had its Aadhaar read and approved by someone on the Srijan team, which is what lets a creator accept
          paid work at all. Prices are fixed by <Link href="/book">the service menu</Link>, not set per creator, so the figure on a
          profile is the figure you pay. Send the job to the one you want, and you are charged nothing until they have accepted it.
        </p>
      </Collapsible>

      <Browse initial={creators} />
    </div>
  );
}
