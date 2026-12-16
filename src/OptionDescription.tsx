import React from 'react';
import Markdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';

export default function OptionDescription({ description }: { description?: string }) {
  return (
    <div className="prose prose-sm prose-slate max-w-none text-slate-500 mb-6 break-words">
      <Markdown
        remarkPlugins={[remarkBreaks]}
        components={{
          // Clicking a link must not also give a dot to the surrounding card
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>{children}</a>
          )
        }}
      >
        {description || 'Keine Beschreibung vorhanden.'}
      </Markdown>
    </div>
  );
}
