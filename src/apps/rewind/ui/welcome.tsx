"use client";

import { useRef, useState } from "react";
import { Lock, Upload } from "lucide-react";

import { cn } from "@/shared/lib";
import { Button, Group, Segmented } from "@/shared/ui/mac";

import type { Strings } from "../model/strings";
import type { Lang } from "../model/types";
import RewindIcon from "../icon";

const ACCEPT = ".json,.html,.htm,.txt,.zip,application/json,text/plain,text/html,application/zip";

type Props = {
  lang: Lang;
  text: Strings;
  error: string | null;
  onLang: (lang: Lang) => void;
  onFiles: (files: File[]) => void;
  onDemo: () => void;
};

export function Welcome({ lang, text, error, onLang, onFiles, onDemo }: Props) {
  const input = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);

  return (
    <div
      className={cn("h-full overflow-y-auto", over && "bg-mac-fill")}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles([...event.dataTransfer.files]);
      }}
    >
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-5 pb-8 pt-12 text-center">
        <RewindIcon className="h-24 w-24" />
        <div>
          <h1 className="text-[28px] font-bold leading-tight">Rewind</h1>
          <p className="text-[15px] text-mac-secondary">{text.tagline}</p>
        </div>
        <Button variant="primary" className="h-11 px-6 text-[15px]" onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          {text.choose}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => {
            onFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <p className="-mt-2 text-mac-tertiary pointer-coarse:hidden">{text.drop}</p>
        <Button onClick={onDemo}>{text.demo}</Button>
        {error && (
          <p role="alert" className="text-status-error">
            {error}
          </p>
        )}
        <p className="flex items-start gap-2 text-left text-mac-secondary">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {text.privacy}
        </p>
        <div className="w-full text-left">
          <Group title={text.howTelegram}>
            <p className="p-3 text-mac-secondary">{text.telegramSteps}</p>
          </Group>
          <Group title={text.howWhatsApp} className="mt-3">
            <p className="p-3 text-mac-secondary">{text.whatsAppSteps}</p>
          </Group>
        </div>
        <Segmented
          label="Language"
          value={lang}
          options={[
            { value: "ru", label: "Русский" },
            { value: "en", label: "English" },
          ]}
          onChange={onLang}
        />
      </div>
    </div>
  );
}
