"use client";
/** The game with the site's own live line, so friends can join. */
import CupRun from "@/components/cuprun/CupRun";
import { siteLine } from "@/lib/party/line";
export default function Play() { return <CupRun makeWire={siteLine} />; }
