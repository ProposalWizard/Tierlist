/** Formatted words (scripts, write-ups) shown safely: only plain formatting gets through, never code. */
import DOMPurify from "dompurify";
import { marked } from "marked";
import { useMemo } from "react";
import css from "./kit.module.css";
export function Md({ children }: { children: string }) {
  const html = useMemo(() => DOMPurify.sanitize(marked.parse(children, { async: false, gfm: true, breaks: true }), { USE_PROFILES: { html: true }, FORBID_TAGS: ["style", "form", "input", "button", "iframe", "img"], FORBID_ATTR: ["style", "class", "id"] }).replace(/<a /g, '<a target="_blank" rel="noreferrer nofollow" '), [children]);
  return <div className={css.md} dangerouslySetInnerHTML={{ __html: html }} />;
}
