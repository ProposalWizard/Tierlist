"use client";
import Survivors from "@/components/survivors/Survivors";
import { siteLine } from "@/lib/party/line";
/** the game with the site's own line to other players */
export default function Online() { return <Survivors makeWire={siteLine} />; }
