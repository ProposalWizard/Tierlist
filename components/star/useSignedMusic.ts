"use client";
import { useEffect, useRef } from "react";
import { clearMusicScene, setMusicScene } from "@/lib/star/gameMusic";

/** Signing day's music (lib/star/gameMusic.ts): the page plays the waiting piece; the moment you have signed, this plays the landing. */
export function useSignedMusic(signed: boolean): void {
  const did = useRef(false);
  useEffect(() => { if (signed && !did.current) { did.current = true; setMusicScene("signed", { kind: "signing", signed: true }, 10); } }, [signed]);
  useEffect(() => () => clearMusicScene("signed"), []);
}
