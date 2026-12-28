/** What covers the page while a file is held over it. */
import { Upload } from "lucide-react";
import css from "./library.module.css";

/** `n`: the version it would become, when the video is known. */
export const Over = ({ n }: { n?: number }) => <div className={css.drop} aria-hidden><Upload /><b>Drop to upload{n && n > 1 ? ` version ${n}` : ""}</b></div>;
