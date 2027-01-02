"use client";
/** The site's own end of it: gives the game the line between phones, and real players' grounds. */
import StadiumRoyale from "@/components/royale/StadiumRoyale";
import { siteLine } from "@/lib/party/line";
import { siteGate } from "./gate";

export default function Game() { return <StadiumRoyale makeWire={siteLine} gate={siteGate} />; }
