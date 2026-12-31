"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText } from "lucide-react";

import type { AppComponentProps } from "@/entities/app";
import type { DocsDocument } from "@/shared/lib/app-data/docs";
import { useBackHandler } from "@/processes/os/sdk";
import { cn } from "@/shared/lib";
import { BackButton, Sidebar, SidebarItem, SidebarSection, Toolbar, ToolbarTitle } from "@/shared/ui/mac";

import { DocsMarkdown } from "./docs-markdown";

export function DocsApp({ windowId }: AppComponentProps) {
  /** Narrow windows show the list or one document, not both. */
  const [opened, setOpened] = useState(false);

  useBackHandler(windowId, opened, () => setOpened(false));
  const [documents, setDocuments] = useState<DocsDocument[] | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const active = useMemo(
    () => documents?.find((document) => document.id === activeId) ?? documents?.[0] ?? null,
    [activeId, documents],
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/docs");
        const payload = (await response.json()) as { documents: DocsDocument[] };

        if (!cancelled) {
          setDocuments(payload.documents);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex h-full">
      <Sidebar className={cn("w-[220px] @max-xl:w-full", opened && "@max-xl:hidden")}>
        <SidebarSection title="Documents">
          {documents?.map((document) => (
            <SidebarItem
              key={document.id}
              icon={<FileText className="h-4 w-4" />}
              selected={document.id === active?.id}
              onClick={() => {
                setActiveId(document.id);
                setOpened(true);
              }}
              title={document.path}
            >
              {document.title}
            </SidebarItem>
          ))}
        </SidebarSection>
        <SidebarSection title="On this page">
          {active?.headings.map((heading) => (
            <SidebarItem
              key={heading.id}
              className={heading.level > 1 ? "pl-5" : undefined}
              onClick={() => {
                setOpened(true);
                // After the page is on screen: a hidden one cannot scroll.
                requestAnimationFrame(() => document.getElementById(heading.id)?.scrollIntoView({ block: "start" }));
              }}
            >
              {heading.title}
            </SidebarItem>
          ))}
        </SidebarSection>
      </Sidebar>

      <div className={cn("flex min-w-0 flex-1 flex-col", !opened && "@max-xl:hidden")}>
        <Toolbar>
          <BackButton label="Docs" onClick={() => setOpened(false)} />
          <ToolbarTitle title={active?.title ?? "Docs"} subtitle={active?.path} />
        </Toolbar>
        <article className="min-h-0 flex-1 select-text overflow-auto px-8 py-5 @max-xl:px-4 text-[13px] leading-[1.6]">
          {active ? (
            <DocsMarkdown content={active.content} />
          ) : (
            <p className="text-mac-secondary">{error ? "The documentation could not be loaded." : "Loading…"}</p>
          )}
        </article>
      </div>
    </div>
  );
}
