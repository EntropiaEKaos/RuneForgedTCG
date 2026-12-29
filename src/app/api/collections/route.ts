import { db } from "@/db";
import { adminCollections } from "@/db/schema";
import { eq } from "drizzle-orm";
import { collectibleCards } from "@/game/cards";
import { ensureCustomCardsLoaded } from "@/game/catalog";
import { DANCE_MACABRE_COLLECTION } from "@/game/cards/dance-macabre";
import { getCardCollection } from "@/game/card-collections";
import { countPublicCardsByCollection } from "@/lib/public-card-catalog";

export const dynamic = "force-dynamic";

function publicCollectionMetadata(value: unknown): { accentColor: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const accentColor = (value as Record<string, unknown>).accentColor;
  return typeof accentColor === "string" && /^#[0-9a-fA-F]{6}$/.test(accentColor)
    ? { accentColor }
    : null;
}

/**
 * Public published-set index.
 *
 * Card counts intentionally use the exact same public collection identity
 * boundary as /api/public/game/cards. Counting only card_catalog_meta rows
 * under-counts code-authored waves that resolve through canonical collection
 * identity (for example later Vanilla waves).
 */
export async function GET() {
  try {
    await ensureCustomCardsLoaded();

    const rows = await db
      .select()
      .from(adminCollections)
      .where(eq(adminCollections.status, "published"))
      .orderBy(adminCollections.releaseDate);

    const publicCounts = countPublicCardsByCollection(collectibleCards(), getCardCollection);

    return Response.json({
      ok: true,
      collections: [...rows.map((c) => ({
        key: c.key,
        code: c.code,
        name: c.name,
        description: c.description,
        symbol: c.symbol,
        banner: c.banner,
        releaseDate: c.releaseDate,
        rotationDate: c.rotationDate,
        lifecycle: (() => {
          const now = Date.now();
          if (c.releaseDate && c.releaseDate.getTime() > now) return "upcoming";
          if (c.rotationDate && c.rotationDate.getTime() <= now) return "rotated";
          return "active";
        })(),
        cardCount: publicCounts.get(c.key) ?? 0,
        metadata: publicCollectionMetadata(c.metadata),
      })), ...(rows.some(c=>c.key===DANCE_MACABRE_COLLECTION.key)?[]:[{...DANCE_MACABRE_COLLECTION,banner:null,releaseDate:null,rotationDate:null,lifecycle:"active",cardCount:publicCounts.get(DANCE_MACABRE_COLLECTION.key)??0,metadata:{accentColor:"#9d3148"}}])],
    }, {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    });
  } catch {
    return Response.json({ ok: false, error: "Public collections unavailable" }, {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
