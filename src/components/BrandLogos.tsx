import { BrandRow } from "@/components/BrandRow";
import Shuffle from "@/components/Shuffle";

// Logos shown on the homepage and Brands page, keyed by filename in public/brands.
const BRANDS: [file: string, name: string][] = [
  ["01", "Ripuraj"],
  ["07", "Ather"],
  ["08", "Kohira"],
  ["09", "OPPO"],
  ["10", "Nothing"],
  ["11", "Sunfeast"],
  ["13", "Bisk Farm"],
  ["14", "TVS"],
  ["15", "LG"],
  ["16", "Bingo!"],
  ["17", "Realme"],
  ["27", "VLCC"],
  ["anmol-industries", "Anmol Industries"],
  ["purabi-dairy", "Purabi Dairy (WAMUL)"],
  ["haldirams", "Haldiram's"],
  ["sunrise-spices", "Sunrise Spices (ITC)"],
  ["ola-electric", "Ola Electric"],
  ["bajaj-auto", "Bajaj Auto"],
  ["chetak-ev", "Chetak EV"],
  ["yamaha", "Yamaha"],
  ["royal-enfield", "Royal Enfield"],
  ["vivo", "Vivo"],
  ["samsung", "Samsung"],
  ["oneplus", "OnePlus"],
  ["voltas", "Voltas"],
  ["whirlpool", "Whirlpool"],
  ["malabar-gold-and-diamonds", "Malabar Gold & Diamonds"],
  ["reliance-jewels", "Reliance Jewels"],
  ["giva", "GIVA"],
  ["lenskart", "Lenskart"],
  ["lakme-salon", "Lakmé Salon"],
  ["star-cement", "Star Cement"],
  ["topcem-cement", "Topcem Cement"],
];

const half = Math.ceil(BRANDS.length / 2);
const ROWS = [BRANDS.slice(0, half), BRANDS.slice(half)];

function Tiles({ brands, copy }: { brands: typeof BRANDS; copy?: boolean }) {
  return brands.map(([file, name], index) => (
    <span key={file} className="brand-tile">
      {/* Load the full loop on page open, giving the first tiles in each row a head start. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/brands/${file}.webp`}
        alt={copy ? "" : name}
        width={150}
        height={84}
        loading="eager"
        fetchPriority={index < 4 ? "auto" : "low"}
        decoding="async"
        draggable={false}
      />
    </span>
  ));
}

/** The section under the home hero: two rows of logos drifting opposite ways on a smoked-glass slab. Press and drag to scroll them. */
export function BrandLogos({ heading = true }: { heading?: boolean }) {
  return (
    <section className="brand-section" {...(heading ? { "aria-labelledby": "brands-heading" } : { "aria-label": "Featured brands" })}>
      <div className="brand-slab">
        {heading && (
          <header className="brand-head">
            <p className="brand-eyebrow">FROM LOCAL NAMES TO NATIONAL ONES</p>
            <Shuffle
              tag="h2"
              id="brands-heading"
              className="brand-title"
              text="WHERE LEADING BRANDS COME"
              ariaLabel="Where leading brands come"
              textAlign="left"
              scrambleCharset="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
              shuffleTimes={2}
              duration={0.45}
              stagger={0.025}
            />
          </header>
        )}
        <div className="brand-rows">
          {ROWS.map((row, i) => (
            <BrandRow key={i} reverse={i % 2 === 1}>
              {/* The second copy makes the loop seamless; screen readers skip it. */}
              <div className="brand-track">
                <div className="brand-set">
                  <Tiles brands={row} />
                </div>
                <div className="brand-set brand-set-copy" aria-hidden="true">
                  <Tiles brands={row} copy />
                </div>
              </div>
            </BrandRow>
          ))}
        </div>
      </div>
    </section>
  );
}
