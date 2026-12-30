import { Button, MacDocumentIcon } from "@/shared/ui/mac";

import { useEditorStart } from "../../model/use-editor-start";

type EditorEmptyProps = {
  error: string | null;
  onOpen: (nodeId: string) => unknown;
};

export function EditorEmpty({ error, onOpen }: EditorEmptyProps) {
  const { recentFiles, createDocument } = useEditorStart(onOpen);

  return (
    <div className="editor-app flex h-full w-full select-none flex-col items-center justify-center gap-4 overflow-auto bg-mac-content p-6">
      <Button variant="primary" onClick={() => void createDocument()}>
        New Document
      </Button>

      {recentFiles.length > 0 ? (
        <section aria-label="Recent documents" className="w-full max-w-[320px]">
          <h3 className="mb-1 px-2 text-[11px] font-semibold text-mac-secondary">Recent</h3>
          {recentFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => onOpen(file.id)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-mac-fill"
            >
              <MacDocumentIcon extension={file.extension} className="h-7 w-6 shrink-0" />
              <span className="truncate">{file.name}</span>
            </button>
          ))}
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="text-[12px] text-red-500">
          {error}
        </p>
      ) : null}
    </div>
  );
}
