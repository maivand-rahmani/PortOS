const CHECKLIST_LINE = /^(\s*- \[)( |x|X)(\] ?)(.*)$/;

export type ChecklistItem = { line: number; done: boolean; text: string };

export function readChecklist(body: string): ChecklistItem[] {
  return body.split("\n").flatMap((value, line) => {
    const match = CHECKLIST_LINE.exec(value);

    return match ? [{ line, done: match[2] !== " ", text: match[4] }] : [];
  });
}

export function toggleChecklistLine(body: string, line: number) {
  return body
    .split("\n")
    .map((value, index) =>
      index === line
        ? value.replace(CHECKLIST_LINE, (_, open, mark, close, text) => `${open}${mark === " " ? "x" : " "}${close}${text}`)
        : value,
    )
    .join("\n");
}
