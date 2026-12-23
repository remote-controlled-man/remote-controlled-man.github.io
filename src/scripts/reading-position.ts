const fraction = (part: number, span: number) =>
  span > 0 ? Math.min(1, Math.max(0, part / span)) : 0;

function measure(page: HTMLElement, viewport?: HTMLElement) {
  const paper = page.querySelector<HTMLElement>('article.post.reader-paper');
  const body = paper?.querySelector<HTMLElement>('.post-body');
  const scroller = viewport ?? document.scrollingElement;
  if (!paper || !body || !scroller) return;

  const bar = page.querySelector<HTMLElement>('.reader-toolbar');
  const line =
    (viewport?.getBoundingClientRect().top ?? 0) +
    (bar?.offsetHeight ?? 0) +
    12;
  const sections: HTMLElement[][] = [[]];
  let section = sections[0];
  for (const child of paper.children as HTMLCollectionOf<HTMLElement>) {
    if (child === body) {
      for (const block of body.children as HTMLCollectionOf<HTMLElement>) {
        if (block.tagName === 'H2') {
          section = [];
          sections.push(section);
        }
        section.push(block);
      }
    } else if (child.tagName === 'HEADER') {
      section.push(child);
    } else {
      sections.push([child]);
    }
  }
  return {
    scroller,
    line,
    sections: sections.filter((blocks) => blocks.length),
    travel: Math.max(0, scroller.scrollHeight - scroller.clientHeight),
  };
}

export function captureReadingPosition(
  page: HTMLElement,
  viewport?: HTMLElement,
) {
  const geometry = measure(page, viewport);
  if (!geometry || geometry.scroller.scrollTop < 2) return;
  const { sections, line, scroller, travel } = geometry;
  const progress = fraction(scroller.scrollTop, travel);
  const index = sections.findIndex(
    (section) => section.at(-1)!.getBoundingClientRect().bottom > line,
  );
  if (index < 0) return String(progress);
  const section = sections[index];
  const blockIndex = section.findIndex(
    (element) => element.getBoundingClientRect().bottom > line,
  );
  const block = section[blockIndex];
  const bounds = block.getBoundingClientRect();
  const start = section[0].getBoundingClientRect().top;
  const end = section.at(-1)!.getBoundingClientRect().bottom;
  return [
    progress,
    sections.length,
    index,
    fraction(line - start, end - start),
    section.length,
    blockIndex,
    fraction(line - bounds.top, bounds.height),
    block.tagName,
  ].join(':');
}

export function restoreReadingPosition(
  page: HTMLElement,
  spot: string | null,
  viewport?: HTMLElement,
) {
  if (!spot) return;
  const geometry = measure(page, viewport);
  if (!geometry) return;
  const { sections, line, scroller, travel } = geometry;
  const values = spot.split(':');
  const [progress, count, index, inSection, blocks, blockIndex, inBlock] =
    values.slice(0, 7).map(Number);
  if (!Number.isFinite(progress)) return;
  let target = fraction(progress, 1) * travel;
  const section = sections.length === count ? sections[index] : undefined;
  if (section && Number.isFinite(inSection)) {
    const block = section[blockIndex];
    const sameBlock =
      section.length === blocks &&
      block &&
      block.tagName === values[7] &&
      Number.isFinite(inBlock);
    const first = (sameBlock ? block : section[0]).getBoundingClientRect();
    const end = sameBlock
      ? first.bottom
      : section.at(-1)!.getBoundingClientRect().bottom;
    const point =
      first.top +
      (end - first.top) * fraction(sameBlock ? inBlock : inSection, 1);
    target = scroller.scrollTop + point - line;
  }
  scroller.scrollTop = Math.round(Math.max(0, Math.min(target, travel)));
}
