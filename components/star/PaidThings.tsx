"use client";
/**
 * The paid-things check (lib/star/usePaidThings.ts) as a piece the game loads
 * just after its first screen, so the wallet code is not in the first download
 * (the size guard, 25 Dec 2026). It draws nothing.
 */
import type { Dispatch, SetStateAction } from "react";
import type { CareerState } from "@/lib/star/types";
import { usePaidThings } from "@/lib/star/usePaidThings";

export default function PaidThings({ career, setCareer, atHome, say }: {
  career: CareerState | null;
  setCareer: Dispatch<SetStateAction<CareerState | null>>;
  atHome: boolean;
  say: (line: string) => void;
}) {
  usePaidThings(career, setCareer, atHome, say);
  return null;
}
