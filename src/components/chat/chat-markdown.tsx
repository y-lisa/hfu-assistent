import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

/** README images use `public/...` paths; Next serves `public` at `/`. */
function resolveMarkdownImageSrc(src: string | Blob | undefined): string | undefined {
  if (src === undefined) return undefined;
  if (typeof src !== "string") return URL.createObjectURL(src);
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("//")) return src;
  if (src.startsWith("/")) return src;
  if (src.startsWith("public/")) return `/${src.slice("public/".length)}`;
  return `/${src.replace(/^\.\//, "")}`;
}

interface ChatMarkdownProps {
  content: string;
  className?: string;
}

export function ChatMarkdown({ content, className }: ChatMarkdownProps) {
  return (
    <div className={cn("text-sm text-[--color-text-primary] leading-relaxed [&>*:first-child]:mt-0", className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-[--color-text-primary]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          h1: ({ children }) => (
            <h1 className="mb-2 mt-3 text-xl font-semibold text-[--color-text-primary] first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-2 mt-3 text-lg font-semibold text-[--color-text-primary] first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-2 mt-3 text-base font-semibold text-[--color-text-primary] first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mb-1 mt-2 text-sm font-semibold text-[--color-text-primary] first:mt-0">
              {children}
            </h4>
          ),
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 pl-5 marker:text-[--color-text-secondary]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5 marker:text-[--color-text-secondary]">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-2 border-l-2 border-[--color-border-brand] pl-3 text-[--color-text-secondary] italic">
              {children}
            </blockquote>
          ),
          img: ({ src, alt }) => (
            // eslint-disable-next-line @next/next/no-img-element -- markdown content; URLs are resolved for README parity
            <img
              src={resolveMarkdownImageSrc(src)}
              alt={alt ?? ""}
              className="my-2 max-h-[min(70vh,32rem)] w-auto max-w-full rounded-lg border border-[--color-border-default] object-contain shadow-sm"
            />
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[--color-text-brand] underline underline-offset-2 transition-colors duration-150 hover:text-[--color-interactive-hover]"
            >
              {children}
            </a>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = className !== undefined;
            if (isBlock) {
              return (
                <code className={cn("font-mono text-sm text-[--color-text-primary]", className)} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <code
                className="rounded-md bg-[--color-brand-50] px-1.5 py-0.5 font-mono text-sm text-[--color-brand-700] dark:bg-[--color-brand-900] dark:text-[--color-brand-300]"
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-2 overflow-x-auto rounded-md border border-[--color-border-default] bg-[--color-bg-subtle] p-3 text-sm">
              {children}
            </pre>
          ),
          hr: () => <hr className="my-3 border-0 border-t border-[--color-border-default]" />,
          table: ({ children }) => (
            <div className="my-2 max-w-full overflow-x-auto">
              <table className="w-full min-w-[12rem] border-collapse border border-[--color-border-default] text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[--color-bg-subtle]">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="border border-[--color-border-default] px-2 py-1.5 text-left font-semibold text-[--color-text-primary]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-[--color-border-default] px-2 py-1.5 align-top">{children}</td>
          ),
          tr: ({ children }) => <tr>{children}</tr>,
          tbody: ({ children }) => <tbody>{children}</tbody>,
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
