import React from "react";
import { Link } from "@tanstack/react-router";

/** Presentation only: unresolved auth must never advertise guest registration. */
export function HomePicksLink({ signedIn }: { signedIn: boolean | null }) {
  if (signedIn === null) return null;
  return (
    <Link
      to={signedIn ? "/predictor" : "/today"}
      className="rounded-[8px] bg-gold px-3 py-2 text-[13px] font-bold text-ink"
      data-testid={signedIn ? "today-picks-link" : "demo-race-link"}
    >
      {signedIn ? "睇今日四揀 →" : "免登記睇示範場（第 1 場）四揀 →"}
    </Link>
  );
}