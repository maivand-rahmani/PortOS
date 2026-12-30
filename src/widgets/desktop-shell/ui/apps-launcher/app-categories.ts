/** Filter chips of the Apps panel. An app that is not listed here is under Other. */
const CATEGORY_BY_APP: Record<string, string> = {
  calculator: "Utilities",
  clock: "Utilities",
  files: "Utilities",
  settings: "Utilities",
  "system-info": "Utilities",
  docs: "Productivity",
  editor: "Productivity",
  notes: "Productivity",
  terminal: "Developer Tools",
};

export function categoryOf(appId: string) {
  return CATEGORY_BY_APP[appId] ?? "Other";
}
