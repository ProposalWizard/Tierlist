"use client";
/** The site's own end of it: gives the game the line between phones. */
import StadiumRoyale from "@/components/royale/StadiumRoyale";
import { siteLine } from "@/lib/party/line";

export default function Game() { return <StadiumRoyale makeWire={siteLine} />; }
