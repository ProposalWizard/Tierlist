"use client";
/** The game with the site's live line, so two people can play each other. */
import FootballChess from "@/components/footballchess/FootballChess";
import { siteLine } from "@/lib/party/line";
import { siteDesk } from "./desk";
export default function Online() { return <FootballChess makeWire={siteLine} desk={siteDesk} />; }
