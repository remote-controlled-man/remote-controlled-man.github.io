function enableDiagramZoom(paper: HTMLElement, signal: AbortSignal) {
  const [enlarge, fit] = document.documentElement.lang.startsWith('zh')
    ? ['放大配图', '查看全图']
    : ['Enlarge diagram', 'Fit diagram'];
  for (const image of paper.querySelectorAll<HTMLImageElement>(
    '.post-art > img',
  )) {
    const frame = document.createElement('div');
    frame.className = 'diagram-frame';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'diagram-zoom';
    image.replaceWith(frame, button);
    frame.append(image);

    function setZoom(zoomed: boolean) {
      frame.classList.toggle('zoomed', zoomed);
      frame.tabIndex = zoomed ? 0 : -1;
      button.textContent = zoomed ? fit : enlarge;
    }
    const toggle = () => {
      if (!button.offsetWidth) return;
      setZoom(!frame.classList.contains('zoomed'));
      frame.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: 'instant',
      });
    };
    setZoom(false);
    button.addEventListener('click', toggle, { signal });
    image.addEventListener('click', toggle, { signal });
    signal.addEventListener('abort', () => {
      frame.replaceWith(image);
      button.remove();
    });
  }
}

export function mountReadingHud(
  page: HTMLElement,
  url: URL,
  viewport?: HTMLElement,
) {
  const paper = page.querySelector<HTMLElement>('article.post.reader-paper');
  const bar = page.querySelector<HTMLElement>('.reader-toolbar');
  const progress = page.querySelector<HTMLProgressElement>(
    '[data-reading-progress]',
  );
  const chapters = page.querySelector<HTMLDetailsElement>(
    '[data-reading-chapters]',
  );
  if (!paper || !bar || !progress || !chapters) return;

  const list = chapters.querySelector('ul')!;
  for (const heading of paper.querySelectorAll<HTMLElement>(
    '.post-body h2[id]',
  )) {
    const chapter = document.createElement('li');
    const link = document.createElement('a');
    const destination = new URL(url);
    destination.hash = heading.id;
    link.href = destination.href;
    link.textContent = heading.textContent;
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
      chapters.open = false;
      if (!viewport) return;
      event.preventDefault();
      const distance =
        heading.getBoundingClientRect().top -
        viewport.getBoundingClientRect().top -
        bar.offsetHeight -
        12;
      viewport.scrollBy(0, distance);
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    });
    chapter.append(link);
    list.append(chapter);
  }
  chapters.hidden = !list.childElementCount;
  progress.hidden = false;

  function closeChapters() {
    if (!chapters?.open) return false;
    chapters.open = false;
    chapters.querySelector('summary')?.focus({ preventScroll: true });
    return true;
  }

  const controls = new AbortController();
  const { signal } = controls;
  enableDiagramZoom(paper, signal);
  document.addEventListener(
    'click',
    (event) => {
      if (chapters.open && !chapters.contains(event.target as Node))
        chapters.open = false;
    },
    { signal },
  );
  // In the cabinet, Escape and B both go through the reader's back action.
  if (!viewport) {
    document.addEventListener(
      'keydown',
      (event) => {
        if (
          event.key === 'Escape' &&
          !event.defaultPrevented &&
          !document.querySelector('dialog[open]') &&
          closeChapters()
        )
          event.preventDefault();
      },
      { signal },
    );
  }

  const updateProgress = () => {
    const bounds = paper.getBoundingClientRect();
    const height = viewport?.clientHeight ?? window.innerHeight;
    const start =
      (viewport?.getBoundingClientRect().top ?? 0) + bar.offsetHeight;
    const travel = bounds.height + bar.offsetHeight - height;
    progress.value =
      travel <= 0
        ? 100
        : Math.round(
            Math.min(1, Math.max(0, (start - bounds.top) / travel)) * 100,
          );
  };

  const scrollTarget = viewport ?? window;
  scrollTarget.addEventListener('scroll', updateProgress, { passive: true });
  const resize = new ResizeObserver(updateProgress);
  resize.observe(paper);
  resize.observe(bar);
  if (viewport) resize.observe(viewport);
  else window.addEventListener('resize', updateProgress);

  updateProgress();
  return {
    closeChapters,
    dispose() {
      controls.abort();
      scrollTarget.removeEventListener('scroll', updateProgress);
      if (!viewport) window.removeEventListener('resize', updateProgress);
      resize.disconnect();
      chapters.hidden = true;
      chapters.open = false;
      list.replaceChildren();
      progress.hidden = true;
    },
  };
}
