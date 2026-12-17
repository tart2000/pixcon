"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "./UiIcons";

/** Copies a page's content, written out as Markdown (for docs, READMEs or an AI assistant). */
export function CopyMarkdownButton({ markdown, className = "" }: { markdown: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button className={`btn shrink-0 ${className}`} onClick={copy}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "Copied" : "Copy as Markdown"}
    </button>
  );
}
