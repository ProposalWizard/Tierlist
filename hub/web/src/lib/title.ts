/** The words in the browser tab: useTitle("Calendar") → "Calendar · Knowitball". */
import { useEffect } from "react";
let place = "Content hub";
export const setPlace = (name: string) => { place = name; };
export function useTitle(title: string | null | undefined) { useEffect(() => { document.title = title ? `${title} · ${place}` : place; }, [title]); }
