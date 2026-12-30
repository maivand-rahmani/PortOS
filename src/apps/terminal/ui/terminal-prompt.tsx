const PROMPT = /^([^@\s]*@portos):([^$]*)\$ ?([\s\S]*)$/;

/** Colours a `user@portos:path$ command` line. Other text is shown as it is. */
export function PromptLine({ text }: { text: string }) {
  const match = text.match(PROMPT);

  if (!match) {
    return text;
  }

  const [, user, path, command] = match;

  return (
    <>
      <span className="font-bold text-[#5af78e]">{user}</span>:
      <span className="font-bold text-[#57c7ff]">{path}</span>$ {command}
    </>
  );
}
