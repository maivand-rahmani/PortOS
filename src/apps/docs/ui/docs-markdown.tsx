import { slugifyDocsHeading } from "@/shared/lib";

/** Turns `backticked` text into code spans. */
function inline(text: string) {
  return text.split(/`([^`]+)`/).map((part, index) =>
    index % 2 === 1 ? (
      <code key={index} className="rounded bg-mac-fill px-1 font-mono text-[0.92em]">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

function Body({ text }: { text: string }) {
  const lines = text.split("\n");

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

/** Headings, lists, and paragraphs of a documentation file. */
export function DocsMarkdown({ content }: { content: string }) {
  return content.split(/\n\n+/).map((block, index) => {
    const heading = block.match(/^(#{1,3})\s+(.+)(?:\n([\s\S]+))?$/);

    if (!heading) {
      return <Body key={index} text={block} />;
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
