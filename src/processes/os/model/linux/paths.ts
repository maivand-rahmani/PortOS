export const depth = (path: string) => path.split("/").length;
export const parentOf = (path: string) => path.slice(0, Math.max(path.lastIndexOf("/"), 0));
export const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
export const isUnder = (path: string, folder: string) => path.startsWith(`${folder}/`);

/** "a/b.txt" becomes "a/b (Linux copy).txt", then "a/b (Linux copy 2).txt". */
export function copyPath(path: string, taken: (candidate: string) => boolean) {
  const name = nameOf(path);
  const dot = name.lastIndexOf(".");
  const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
  const prefix = path.slice(0, path.length - name.length);

  for (let count = 1; ; count += 1) {
    const candidate = `${prefix}${stem} (Linux copy${count > 1 ? ` ${count}` : ""})${extension}`;

    if (!taken(candidate)) {
      return candidate;
    }
  }
}
