export type TerminalKey = { label: string; name: string; press: () => void };

/** The keys a phone's keyboard lacks, in a row above it. */
export function TerminalKeys({ keys }: { keys: TerminalKey[] }) {
  return (
    <div role="toolbar" aria-label="Terminal keys" className="flex shrink-0 gap-1 overflow-x-auto bg-[#2a2a2c] p-1">
      {keys.map((key) => (
        <button
          key={key.name}
          type="button"
          aria-label={key.name}
          // Taking focus would close the keyboard.
          onPointerDown={(event) => event.preventDefault()}
          onClick={key.press}
          className="h-10 min-w-11 flex-1 rounded-md bg-[#48484b] px-2 font-mono text-[14px] text-white active:brightness-150"
        >
          {key.label}
        </button>
      ))}
    </div>
  );
}
