type Direction = 'up' | 'right' | 'down' | 'left';
type PulseResult = 'edge' | 'wall' | 'loop' | 'needs-relays' | 'clear';

type PulseStep = {
  cell: number;
  entry?: Direction;
  exit?: Direction;
};

export const relayLevels = [
  {
    name: { en: 'First Bounce', zh: '转个弯' },
    board: ['..#...', '..b..E', '...#..', '...b..', '>.b..#', '...#..'],
  },
  {
    name: { en: 'The Relay', zh: '点亮中继' },
    board: ['..#...', '.b..s.', '#..#..', '....r.', '.s...E', '>...b.'],
  },
  {
    name: { en: 'Long Way Round', zh: '绕个远路' },
    board: ['..s.Eb', '.s..s.', '..b.ss', '>s...#', '..#.r.', '.sr.b.'],
  },
] as const;

const opposite: Record<Direction, Direction> = {
  up: 'down',
  right: 'left',
  down: 'up',
  left: 'right',
};

const slash: Record<Direction, Direction> = {
  up: 'right',
  right: 'up',
  down: 'left',
  left: 'down',
};

const backslash: Record<Direction, Direction> = {
  up: 'left',
  right: 'down',
  down: 'right',
  left: 'up',
};

export function tracePulse(board: readonly string[]) {
  const width = board[0].length;
  const cells = board.join('');
  const relayCount = [...cells].filter((cell) => cell === 'r').length;
  const charged = new Set<number>();
  const visited = new Set<string>();
  let cell = cells.indexOf('>');
  let direction: Direction = 'right';
  const path: PulseStep[] = [{ cell, exit: direction }];

  function finish(result: PulseResult) {
    return { path, result, charged: [...charged] };
  }

  while (true) {
    const row = Math.floor(cell / width);
    const column = cell % width;
    const nextRow =
      row + Number(direction === 'down') - Number(direction === 'up');
    const nextColumn =
      column + Number(direction === 'right') - Number(direction === 'left');
    if (
      nextRow < 0 ||
      nextRow >= board.length ||
      nextColumn < 0 ||
      nextColumn >= width
    )
      return finish('edge');

    cell = nextRow * width + nextColumn;
    const state = `${cell}:${direction}`;
    if (visited.has(state)) return finish('loop');
    visited.add(state);

    const tile = cells[cell];
    const step: PulseStep = { cell, entry: opposite[direction] };
    path.push(step);
    if (tile === '#') return finish('wall');
    if (tile === 'r') charged.add(cell);
    if (tile === 'E')
      return finish(charged.size === relayCount ? 'clear' : 'needs-relays');
    if (tile === 's') direction = slash[direction];
    if (tile === 'b') direction = backslash[direction];
    step.exit = direction;
  }
}
