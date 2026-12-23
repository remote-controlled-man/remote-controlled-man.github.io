import { parse } from 'yaml';

const text = (value) => ({ type: 'text', value: String(value) });
const element = (tagName, children, properties = {}) => ({
  type: 'element',
  tagName,
  properties,
  children,
});

function comparison(source, file) {
  const { title, values, caption } = parse(source, { maxAliasCount: 0 }) ?? {};
  const rows = Object.entries(values ?? {});
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    (caption !== undefined && typeof caption !== 'string') ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    rows.length < 2 ||
    rows.some(
      ([label, value]) => !label.trim() || !Number.isFinite(value) || value < 0,
    )
  ) {
    throw new Error(
      `Invalid chart in ${file}: provide a title and at least two labeled, nonnegative numbers`,
    );
  }
  const max = Math.max(...rows.map(([, value]) => value)) || 1;
  const bars = rows.map(([label, value]) =>
    element(
      'div',
      [element('dt', [text(label)]), element('dd', [text(value)])],
      { style: `--bar-width:${(value / max) * 100}%` },
    ),
  );
  return element(
    'figure',
    [
      element('figcaption', [text(title)]),
      element('dl', bars),
      ...(caption ? [element('p', [text(caption)])] : []),
    ],
    { className: ['post-fig'] },
  );
}

export const postFigures = {
  name: 'post-figures',
  element: {
    filter: ['p', 'pre'],
    visit(node, ctx) {
      if (node.children.length !== 1) return;
      const child = node.children[0];
      if (
        node.tagName === 'pre' &&
        child.tagName === 'code' &&
        (child.data?.lang === 'chart' ||
          child.properties?.className?.includes('language-chart'))
      ) {
        return comparison(ctx.textContent(child), ctx.fileURL);
      }
      // Keep the original img node so Astro can still resolve and size the file.
      if (node.tagName !== 'p' || child.tagName !== 'img') return;
      ctx.setField(node, 'tagName', 'figure');
      ctx.setProperty(node, 'className', ['post-art']);
      const caption = child.properties?.title;
      if (caption) {
        ctx.setProperty(child, 'title', null);
        ctx.appendChild(node, element('figcaption', [text(caption)]));
      }
    },
  },
};
