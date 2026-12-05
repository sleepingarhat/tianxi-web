import { requireTier } from "./tier.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const listFeatureRaces = createServerFn({ method: "GET" })
  .middleware([requireTier("registered")])
  .inputValidator((data: unknown) => z.object({ date: z.string().optional() }).parse(data ?? {}))
  .handler(async ({ data }) => {
    const { listRaces } = await import("./features.server");
    const list = await listRaces(data.date);
    // The registered directory never forwards future score/detail additions.
    return {
      dates: list.dates,
      races: list.races.map((race) => ({
        id: race.id,
        date: race.date,
        venue: race.venue,
        raceNumber: race.raceNumber,
        distance: race.distance,
        className: race.className,
        going: race.going,
        course: race.course,
      })),
    };
  });

export const getFeatureRace = createServerFn({ method: "GET" })
  .middleware([requireTier("pro")])
  .inputValidator((data: unknown) => z.object({ raceId: z.string().min(1) }).parse(data))
  .handler(async ({ data }) => {
    const { buildFeatureRace } = await import("./features.server");
    return buildFeatureRace(data.raceId);
  });
