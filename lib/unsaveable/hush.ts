/** Names the game never brings up by itself. They still count if you type them. */
import { fold } from "./data";
const HUSH = new Set(["adam johnson", "mason greenwood", "benjamin mendy", "robinho", "dani alves", "thomas partey", "ched evans", "graham rix", "santi mina", "ruben semedo", "marlon king"]);
export const hushed = (name: string) => HUSH.has(fold(name));
