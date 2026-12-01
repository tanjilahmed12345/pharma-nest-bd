import { Fragment, type ReactNode } from 'react';

/**
 * Fill `{name}` placeholders in a translated sentence with React nodes (links, bold
 * text), so word order can differ per language: "I agree to the {terms} and {privacy}"
 * vs "আমি {terms} ও {privacy}-এ সম্মত". Unknown placeholders are kept as text.
 */
export function richText(template: string, nodes: Record<string, ReactNode>): ReactNode {
  const parts = template.split(/(\{\w+\})/g);
  return parts.map((part, i) => {
    const match = /^\{(\w+)\}$/.exec(part);
    if (match && match[1] in nodes) return <Fragment key={i}>{nodes[match[1]]}</Fragment>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
