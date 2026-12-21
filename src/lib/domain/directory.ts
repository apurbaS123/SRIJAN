import type { Creator } from "./types";

export interface DirectoryFilters {
  service: string;
  state: string;
  available: boolean;
  q: string;
}

type Searchable = Pick<Creator, "name" | "bio" | "services" | "available" | "stateId">;

/** Search the same fields in the API and the already-loaded public directory. */
export function filterCreators<T extends Searchable>(creators: T[], { service, state, available, q }: DirectoryFilters) {
  const text = q.trim().toLowerCase().slice(0, 100);
  return creators.filter((c) =>
    (!service || c.services.some((s) => s.key === service)) &&
    (!state || c.stateId === state) &&
    (!available || c.available) &&
    (!text || `${c.name} ${c.bio} ${c.services.map((s) => s.title).join(" ")}`.toLowerCase().includes(text))
  );
}
