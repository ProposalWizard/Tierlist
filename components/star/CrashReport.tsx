"use client";
/** The "Report a problem" button on the page a crash shows (app/error.tsx), in the football game only: the site's own form is in its footer. */
import { useEffect, useState } from "react";
import { isGamePath } from "@/lib/star/gamePath";
import ReportProblem from "./ReportProblem";

export default function CrashReport({ broke }: { broke: string }) {
  const [here, setHere] = useState(false);
  useEffect(() => { setHere(isGamePath(window.location.pathname)); }, []);
  return here ? <div className="mt-3"><ReportProblem broke={broke} /></div> : null;
}
