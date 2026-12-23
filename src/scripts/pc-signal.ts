import { relayLevels, tracePulse } from './relay-route';

export function mountSignal(panel: HTMLElement, sound: (cue: string) => void) {
  const tiles = [
    ...panel.querySelectorAll<HTMLButtonElement>('[data-signal-cell]'),
  ];
  const stage = panel.querySelector<HTMLElement>('[data-signal-stage]')!;
  const status = panel.querySelector<HTMLElement>('[data-signal-status]')!;
  const count = panel.querySelector<HTMLOutputElement>('[data-signal-count]')!;
  const relayMeter = panel.querySelector<HTMLElement>('[data-signal-relays]')!;
  const relayCount = relayMeter.querySelector('b')!;
  const fire = panel.querySelector<HTMLButtonElement>('[data-signal-fire]')!;
  const reset = panel.querySelector<HTMLButtonElement>('[data-signal-reset]')!;
  const locale = panel.dataset.locale === 'zh' ? 'zh' : 'en';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const width = relayLevels[0].board[0].length;
  const length = tiles.length;
  const descriptions = {
    '.': panel.dataset.empty,
    '#': panel.dataset.wallName,
    '>': panel.dataset.source,
    r: panel.dataset.relay,
    E: panel.dataset.target,
    s: panel.dataset.mirror + ' ／',
    b: panel.dataset.mirror + ' ＼',
  };

  let level = 0;
  let board: string[] = [];
  let selected = 0;
  let relayTotal = 0;
  let litRelays = 0;
  let running = false;
  let cleared = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let head: HTMLElement | undefined;

  function drawTiles() {
    for (const [index, tile] of tiles.entries()) {
      const shape = board[Math.floor(index / width)][
        index % width
      ] as keyof typeof descriptions;
      tile.dataset.tile = shape;
      tile.toggleAttribute('data-marker', index === selected);
      tile.tabIndex = index === selected ? 0 : -1;
      tile.setAttribute(
        'aria-label',
        `${tile.dataset.coordinate} · ${descriptions[shape]}`,
      );
    }
  }

  function clearBeam() {
    head = undefined;
    litRelays = 0;
    relayCount.textContent = `0 / ${relayTotal}`;
    for (const tile of tiles) {
      tile.removeAttribute('data-beam');
      tile.removeAttribute('data-head');
      tile.removeAttribute('data-charged');
    }
    status.textContent = '';
  }

  function restart(next: number, moveFocus = true) {
    clearTimeout(timer);
    level = next;
    board = [...relayLevels[level].board];
    const layout = board.join('');
    relayTotal = [...layout].filter((tile) => tile === 'r').length;
    relayMeter.hidden = !relayTotal;
    selected = layout.search(/[sb]/);
    running = false;
    cleared = false;
    panel.removeAttribute('data-result');
    fire.removeAttribute('aria-disabled');
    fire.textContent = panel.dataset.fire!;
    stage.textContent = relayLevels[level].name[locale];
    count.value = `${level + 1} / ${relayLevels.length}`;
    clearBeam();
    drawTiles();
    if (moveFocus) tiles[selected].focus({ preventScroll: true });
  }

  function select(next: number, audible = true) {
    if (next === selected) return;
    selected = next;
    drawTiles();
    tiles[selected].focus({ preventScroll: true });
    if (audible) sound('select');
  }

  function move(direction: string) {
    const column = selected % width;
    if (direction === 'left' && column > 0) select(selected - 1);
    if (direction === 'right' && column < width - 1) select(selected + 1);
    if (direction === 'up' && selected >= width) select(selected - width);
    if (direction === 'down' && selected < length - width)
      select(selected + width);
  }

  function turn() {
    if (running || cleared) return;
    const row = Math.floor(selected / width);
    const column = selected % width;
    const tile = board[row][column];
    if (tile === '>') launch();
    if (tile !== 's' && tile !== 'b') return;
    board[row] =
      board[row].slice(0, column) +
      (tile === 's' ? 'b' : 's') +
      board[row].slice(column + 1);
    panel.removeAttribute('data-result');
    clearBeam();
    drawTiles();
    sound('select');
  }

  function launch() {
    if (running) return;
    if (cleared) {
      restart((level + 1) % relayLevels.length);
      sound('open');
      return;
    }
    const run = tracePulse(board);
    const lastLevel = level === relayLevels.length - 1;
    const outcomes = {
      clear: lastLevel ? panel.dataset.win! : panel.dataset.clear!,
      edge: panel.dataset.edge!,
      wall: panel.dataset.wall!,
      loop: panel.dataset.loop!,
      'needs-relays': panel.dataset.needsRelays!,
    };
    clearBeam();
    panel.removeAttribute('data-result');
    running = true;
    fire.setAttribute('aria-disabled', 'true');
    sound('signal');

    function illuminate(step: (typeof run.path)[number]) {
      const tile = tiles[step.cell];
      const rays = [tile.dataset.beam, step.entry, step.exit].filter(Boolean);
      tile.dataset.beam = rays.join(' ');
      head?.removeAttribute('data-head');
      tile.setAttribute('data-head', '');
      head = tile;
      if (tile.dataset.tile === 'r' && !tile.hasAttribute('data-charged')) {
        tile.setAttribute('data-charged', '');
        relayCount.textContent = `${++litRelays} / ${relayTotal}`;
      }
    }

    function finish() {
      running = false;
      cleared = run.result === 'clear';
      panel.dataset.result = run.result;
      status.textContent = outcomes[run.result];
      fire.removeAttribute('aria-disabled');
      if (cleared)
        fire.textContent = lastLevel
          ? panel.dataset.replay!
          : panel.dataset.next!;
      sound(cleared ? 'ready' : 'miss');
    }

    if (reducedMotion.matches) {
      run.path.forEach(illuminate);
      finish();
      return;
    }

    let step = 0;
    function advance() {
      illuminate(run.path[step++]);
      if (step < run.path.length) timer = setTimeout(advance, 78);
      else finish();
    }
    advance();
  }

  tiles.forEach((tile, index) =>
    tile.addEventListener('click', () => {
      if (index !== selected)
        select(index, !['>', 's', 'b'].includes(tile.dataset.tile!));
      turn();
    }),
  );
  fire.addEventListener('click', launch);
  reset.addEventListener('click', () => {
    restart(level);
    sound('select');
  });
  panel.addEventListener('keydown', (event) => {
    if (
      event.key === ' ' &&
      (event.target as Element).matches('[data-signal-cell]')
    ) {
      event.preventDefault();
      launch();
    }
  });

  restart(0, false);
  return {
    move,
    turn,
    dispose: () => clearTimeout(timer),
  };
}
