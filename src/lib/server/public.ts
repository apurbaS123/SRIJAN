// Public marketplace data, read on the server so a page can ship it in its HTML.
//
// The same data /api/creators returns to a browser. It exists separately because a server
// component cannot sensibly call its own HTTP route — it already has the database — and because
// what a crawler, a scripting-off browser or a slow phone gets on the first paint should not
// depend on a round trip.
import { creatorPublic, migrateCreator, type CreatorPublic } from "@/lib/domain/views";
import { verifiedCreators } from "./pg";
import { readDb, storeSql } from "./store";

async function directoryRecords() {
  const sql = storeSql();
  if (sql) {
    try {
      // Existing installations can serve Explore without schema setup or loading
      // unrelated marketplace tables on each new server instance.
      const records = await verifiedCreators(sql);
      records.forEach(migrateCreator);
      return records;
    } catch (error) {
      // Missing table/schema on first run: let the normal store initialise it.
      const code = (error as { code?: string }).code;
      if (code !== "42P01" && code !== "3F000") throw error;
    }
  }
  const { result } = await readDb((db) => db.creators.filter((c) => c.verification === "verified"));
  return result;
}

/**
 * Every verified creator, online ones first and then by rating — the same order /api/creators
 * sorts by, so the server's first paint and the browser's refresh agree.
 *
 * Returns an empty list rather than throwing if the database is unreachable: a page with a real
 * heading and no creators is worth more than an error page.
 */
export async function publicCreators(): Promise<CreatorPublic[]> {
  try {
    const creators = await directoryRecords();
    return creators
      .map(creatorPublic)
      .sort((a, b) => Number(b.available) - Number(a.available) || (b.rating ?? 0) - (a.rating ?? 0));
  } catch (e) {
    console.error("Could not list creators for the page", e);
    return [];
  }
}
