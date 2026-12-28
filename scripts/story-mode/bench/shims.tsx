/** What the page asks Next for, done plainly: the talk bench's stand-ins, and one address for the page's whole life. */
export * from "../../talk/bench/shims";
export { default } from "../../talk/bench/shims";
const q = new URLSearchParams(location.search);
export const useSearchParams = () => q;
