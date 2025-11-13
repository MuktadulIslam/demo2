import { Position, Direction, CellType, Ghost } from './types';
import { MAZE } from './constants';

export function isValidMove(position: Position): boolean {
  const { x, y } = position;

  if (y < 0 || y >= MAZE.length || x < 0 || x >= MAZE[0].length) {
    return false;
  }

  return MAZE[y][x] !== CellType.WALL;
}

export function getNextPosition(position: Position, direction: Direction): Position {
  const newPosition = { ...position };

  switch (direction) {
    case Direction.UP:
      newPosition.y -= 1;
      break;
    case Direction.DOWN:
      newPosition.y += 1;
      break;
    case Direction.LEFT:
      newPosition.x -= 1;
      break;
    case Direction.RIGHT:
      newPosition.x += 1;
      break;
  }

  // Wrap around (tunnel effect)
  if (newPosition.x < 0) newPosition.x = MAZE[0].length - 1;
  if (newPosition.x >= MAZE[0].length) newPosition.x = 0;

  return newPosition;
}

export function getRandomDirection(): Direction {
  const directions = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT];
  return directions[Math.floor(Math.random() * directions.length)];
}

export function getValidDirections(position: Position): Direction[] {
  const directions: Direction[] = [];

  if (isValidMove(getNextPosition(position, Direction.UP))) directions.push(Direction.UP);
  if (isValidMove(getNextPosition(position, Direction.DOWN))) directions.push(Direction.DOWN);
  if (isValidMove(getNextPosition(position, Direction.LEFT))) directions.push(Direction.LEFT);
  if (isValidMove(getNextPosition(position, Direction.RIGHT))) directions.push(Direction.RIGHT);

  return directions;
}

export function getDistance(pos1: Position, pos2: Position): number {
  return Math.abs(pos1.x - pos2.x) + Math.abs(pos1.y - pos2.y);
}

export function chasePlayer(ghostPos: Position, pacmanPos: Position, frightened: boolean): Direction {
  const validDirections = getValidDirections(ghostPos);

  if (validDirections.length === 0) {
    return Direction.NONE;
  }

  if (frightened) {
    // Run away from Pacman
    let maxDistance = -1;
    let bestDirection = validDirections[0];

    validDirections.forEach(dir => {
      const nextPos = getNextPosition(ghostPos, dir);
      const distance = getDistance(nextPos, pacmanPos);

      if (distance > maxDistance) {
        maxDistance = distance;
        bestDirection = dir;
      }
    });

    return bestDirection;
  } else {
    // Chase Pacman
    let minDistance = Infinity;
    let bestDirection = validDirections[0];

    validDirections.forEach(dir => {
      const nextPos = getNextPosition(ghostPos, dir);
      const distance = getDistance(nextPos, pacmanPos);

      if (distance < minDistance) {
        minDistance = distance;
        bestDirection = dir;
      }
    });

    return bestDirection;
  }
}

export function checkCollision(pos1: Position, pos2: Position): boolean {
  return pos1.x === pos2.x && pos1.y === pos2.y;
}

export function countRemainingPellets(maze: CellType[][]): number {
  let count = 0;
  maze.forEach(row => {
    row.forEach(cell => {
      if (cell === CellType.PELLET || cell === CellType.POWER_PELLET) {
        count++;
      }
    });
  });
  return count;
}
