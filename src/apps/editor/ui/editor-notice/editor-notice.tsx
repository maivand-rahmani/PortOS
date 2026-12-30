import { Button } from "@/shared/ui/mac";

type EditorNoticeProps = {
  message: string;
  actions: Array<{ label: string; onClick: () => void }>;
};

/** A strip that says why the document needs attention and what can be done. */
export function EditorNotice({ message, actions }: EditorNoticeProps) {
  return (
    <div
      role="alert"
      className="flex shrink-0 flex-wrap items-center gap-2 border-b border-mac-separator bg-mac-toolbar px-3 py-1.5 text-[12px] text-mac-label"
    >
      <span className="min-w-0 flex-1">{message}</span>
      {actions.map((action) => (
        <Button key={action.label} onClick={action.onClick} className="h-6 text-[12px]">
          {action.label}
        </Button>
      ))}
    </div>
  );
}
