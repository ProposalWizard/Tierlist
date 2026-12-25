"use client";
/**
 * THE FIRST TIME ANYTHING HAPPENS (Harry, 24 Dec 2026: "during the game we explain the random events and say
 * there's an easy way to turn these off in the settings"). Shown once per device, before the first event plays.
 * "Just the football" turns Simple mode on (lib/star/life/simpleMode.ts); nothing has started yet, so nothing is lost.
 * Tall phone: messages above the card. Wide or sideways: beside it (decision.css .dd-simple).
 */
import type { CareerState } from "@/lib/star/types";
import { setSimpleMode, setSimpleModeTold } from "@/lib/star/life/simpleMode";
import { ROLE_ID, clubRoleId, personInfo } from "@/lib/star/life/people";
import { lifeOf } from "@/lib/star/life/director";
import "./decision.css";

export default function SimpleModeCard({ career, onKeep, onFootball }: { career: CareerState; onKeep: () => void; onFootball: () => void }) {
  const name = (id: string, other: string) => personInfo(career, id)?.short ?? other;
  const texts: [string, string][] = [
    [name(clubRoleId(career, lifeOf(career), "kitman"), "Kit man"), "Got a minute?"],
    ["Unknown number", "Is this you?"],
    [name(ROLE_ID.agent, "Your agent"), "Don't go on your phone."],
  ];
  const pick = (simple: boolean) => { setSimpleModeTold(true); setSimpleMode(simple); (simple ? onFootball : onKeep)(); };
  return (
    <div className="dd dd-simple" data-simple-card role="dialog" aria-label="Things happen between matches">
      <div className="in">
        <div className="texts" aria-hidden>
          {texts.map(([who, said]) => <div key={who}><small>{who}</small><b>{said}</b></div>)}
        </div>
        <div className="dd-card2">
          <div className="dd-anton">Things happen between matches</div>
          <p>Your phone goes. Somebody&apos;s at the door. Some of it gets you something, and some of it goes on for years.</p>
          <p>Only here for the football? Turn on Simple mode. It&apos;s in Settings, so you can change your mind.</p>
          <div className="btns">
            <button type="button" className="dd-main" data-simple="keep" onClick={() => pick(false)}>Let things happen</button>
            <button type="button" className="dd-ghost" data-simple="football" onClick={() => pick(true)}>Just the football</button>
          </div>
        </div>
      </div>
    </div>
  );
}
