import { slugifyDocsHeading } from "@/shared/lib";

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/;

/** Code spans, bold text, and links. Only web links are made clickable. */
function inline(text: string) {
  return text.split(INLINE).map((part, index) => {
    if (index % 2 === 0) {
      return part;
    }

    if (part.startsWith("`")) {
      return (
        <code key={index} className="rounded bg-mac-fill px-1 font-mono text-[0.92em]">
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    const [, label, href] = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? [];

    return /^https?:\/\//.test(href) ? (
      <a key={index} href={href} target="_blank" rel="noreferrer" className="text-accent hover:underline">
        {label}
      </a>
    ) : (
      label
    );
  });
}

function Table({ lines }: { lines: string[] }) {
  const [head, , ...rows] = lines.map((line) => line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));

  return (
    <div className="mb-3 overflow-x-auto rounded-xl border border-mac-separator">
      <table className="w-full border-collapse text-left">
        <thead className="bg-mac-fill">
          <tr>
            {head.map((cell, index) => (
              <th key={index} className="px-3 py-1.5 font-semibold">{inline(cell)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-mac-separator">
              {row.map((cell, index) => (
                <td key={index} className="px-3 py-1.5 align-top">{inline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Body({ text }: { text: string }) {
  const lines = text.split("\n");

  if (lines.length > 1 && lines[0].startsWith("|") && /^\|[\s:|-]+$/.test(lines[1])) {
    return <Table lines={lines} />;
  }

  if (lines.every((line) => /^(- |\s)/.test(line)) && lines[0].startsWith("- ")) {
    const items = text.slice(2).split("\n- ");

    return (
      <ul className="mb-3 list-disc pl-5">
        {items.map((item, index) => (
          <li key={index}>{inline(item)}</li>
        ))}
      </ul>
    );
  }

  return <p className="mb-3 whitespace-pre-wrap break-words">{inline(text)}</p>;
}

function Blocks({ content }: { content: string }) {
  return content.split(/\n\n+/).map((block, index) => {
    const heading = block.match(/^(#{1,3})\s+(.+)(?:\n([\s\S]+))?$/);

    if (!heading) {
      return block.trim() ? <Body key={index} text={block} /> : null;
    }

    const title = heading[2].trim();
    const Tag = heading[1].length === 1 ? "h2" : heading[1].length === 2 ? "h3" : "h4";

    return (
      <div key={index} className="mb-3">
        <Tag
          id={slugifyDocsHeading(title)}
          className={Tag === "h2" ? "mb-2 mt-2 text-[22px] font-bold" : "mb-1.5 mt-4 text-[15px] font-semibold"}
        >
          {title}
        </Tag>
        {heading[3] ? <Body text={heading[3].trim()} /> : null}
      </div>
    );
  });
}

/** Headings, lists, tables, code blocks, and paragraphs of a documentation file. */
export function DocsMarkdown({ content }: { content: string }) {
  // Fenced code is split off first, because it may contain blank lines and "#".
  return content.split(/^```.*$/m).map((segment, index) =>
    index % 2 === 1 ? (
      <pre key={index} className="mb-3 overflow-x-auto rounded-xl bg-mac-fill p-3 font-mono text-[12px]">
        {segment.replace(/^\n|\n$/g, "")}
      </pre>
    ) : (
      <Blocks key={index} content={segment} />
    ),
  );
}
