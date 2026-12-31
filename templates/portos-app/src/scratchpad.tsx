import { Button, files, notify, Toolbar, ToolbarTitle, useUnsavedWork, type AppComponentProps } from "@portos/sdk";
import { useEffect, useState } from "react";

const FOLDER = "/Documents";
const NAME = "Scratchpad.txt";

export function Scratchpad({ windowId }: AppComponentProps) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState("");
  const [ready, setReady] = useState(false);

  useUnsavedWork(windowId, text !== saved);

  useEffect(() => {
    void files.resolve(`${FOLDER}/${NAME}`).then(async (node) => {
      const content = node?.type === "file" ? (await files.readText(node.id)).content : "";

      setText(content);
      setSaved(content);
      setReady(true);
    });
  }, []);

  const save = async () => {
    try {
      const folder = await files.ensureDirectory(FOLDER);

      await files.writeFileIn(folder.id, NAME, text);
      setSaved(text);
    } catch (error) {
      notify({ title: "Scratchpad", body: String(error), level: "error", appId: "scratchpad" });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <Toolbar inset>
        <ToolbarTitle title="Scratchpad" subtitle={text === saved ? "Saved" : "Edited"} />
        <Button variant="primary" disabled={!ready || text === saved} onClick={() => void save()}>
          Save
        </Button>
      </Toolbar>
      <textarea
        aria-label="Text"
        disabled={!ready}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="min-h-0 flex-1 resize-none bg-transparent p-3 outline-none"
      />
    </div>
  );
}
