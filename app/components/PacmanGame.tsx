'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Position,
  Direction,
  CellType,
  Ghost,
  GameState,
} from '../types';
import {
  MAZE,
  CELL_SIZE,
  GAME_SPEED,
  INITIAL_PACMAN_POSITION,
  INITIAL_GHOSTS,
  FRIGHTENED_DURATION,
  INITIAL_LIVES,
} from '../constants';
import {
  isValidMove,
  getNextPosition,
  chasePlayer,
  checkCollision,
  countRemainingPellets,
} from '../gameUtils';

export default function PacmanGame() {
  const [pacmanPosition, setPacmanPosition] = useState<Position>(INITIAL_PACMAN_POSITION);
  const [pacmanDirection, setPacmanDirection] = useState<Direction>(Direction.NONE);
  const [nextDirection, setNextDirection] = useState<Direction>(Direction.NONE);
  const [ghosts, setGhosts] = useState<Ghost[]>(INITIAL_GHOSTS);
  const [maze, setMaze] = useState<CellType[][]>(JSON.parse(JSON.stringify(MAZE)));
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    lives: INITIAL_LIVES,
    level: 1,
    gameOver: false,
    won: false,
    paused: false,
  });
  const [frightenedMode, setFrightenedMode] = useState(false);
  const frightenedTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [mouthOpen, setMouthOpen] = useState(true);

  // Reset game
  const resetGame = useCallback(() => {
    setPacmanPosition(INITIAL_PACMAN_POSITION);
    setPacmanDirection(Direction.NONE);
    setNextDirection(Direction.NONE);
    setGhosts(JSON.parse(JSON.stringify(INITIAL_GHOSTS)));
    setMaze(JSON.parse(JSON.stringify(MAZE)));
    setGameState({
      score: 0,
      lives: INITIAL_LIVES,
      level: 1,
      gameOver: false,
      won: false,
      paused: false,
    });
    setFrightenedMode(false);
  }, []);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameState.gameOver || gameState.won) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          setNextDirection(Direction.UP);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          setNextDirection(Direction.DOWN);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          setNextDirection(Direction.LEFT);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          setNextDirection(Direction.RIGHT);
          break;
        case ' ':
          setGameState(prev => ({ ...prev, paused: !prev.paused }));
          break;
        case 'r':
        case 'R':
          resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [gameState.gameOver, gameState.won, resetGame]);

  // Pacman mouth animation
  useEffect(() => {
    const interval = setInterval(() => {
      setMouthOpen(prev => !prev);
    }, 150);
    return () => clearInterval(interval);
  }, []);

  // Game loop
  useEffect(() => {
    if (gameState.paused || gameState.gameOver || gameState.won) return;

    const gameLoop = setInterval(() => {
      // Try to change direction
      if (nextDirection !== Direction.NONE) {
        const nextPos = getNextPosition(pacmanPosition, nextDirection);
        if (isValidMove(nextPos)) {
          setPacmanDirection(nextDirection);
        }
      }

      // Move Pacman
      if (pacmanDirection !== Direction.NONE) {
        const newPosition = getNextPosition(pacmanPosition, pacmanDirection);

        if (isValidMove(newPosition)) {
          setPacmanPosition(newPosition);

          // Check for pellet consumption
          const cellType = maze[newPosition.y][newPosition.x];
          if (cellType === CellType.PELLET) {
            setMaze(prev => {
              const newMaze = JSON.parse(JSON.stringify(prev));
              newMaze[newPosition.y][newPosition.x] = CellType.EMPTY;
              return newMaze;
            });
            setGameState(prev => ({ ...prev, score: prev.score + 10 }));
          } else if (cellType === CellType.POWER_PELLET) {
            setMaze(prev => {
              const newMaze = JSON.parse(JSON.stringify(prev));
              newMaze[newPosition.y][newPosition.x] = CellType.EMPTY;
              return newMaze;
            });
            setGameState(prev => ({ ...prev, score: prev.score + 50 }));

            // Activate frightened mode
            setFrightenedMode(true);
            setGhosts(prev => prev.map(g => ({ ...g, frightened: true })));

            if (frightenedTimerRef.current) {
              clearTimeout(frightenedTimerRef.current);
            }

            frightenedTimerRef.current = setTimeout(() => {
              setFrightenedMode(false);
              setGhosts(prev => prev.map(g => ({ ...g, frightened: false })));
            }, FRIGHTENED_DURATION);
          }
        }
      }

      // Move ghosts
      setGhosts(prev => prev.map(ghost => {
        const direction = chasePlayer(ghost.position, pacmanPosition, ghost.frightened);
        const newPosition = getNextPosition(ghost.position, direction);

        if (isValidMove(newPosition)) {
          return { ...ghost, position: newPosition };
        }
        return ghost;
      }));

      // Check collision with ghosts
      setGhosts(prev => {
        let newGhosts = [...prev];
        let collision = false;

        newGhosts.forEach(ghost => {
          if (checkCollision(pacmanPosition, ghost.position)) {
            if (ghost.frightened) {
              // Eat ghost
              setGameState(s => ({ ...s, score: s.score + 200 }));
              // Reset ghost to initial position
              const initialGhost = INITIAL_GHOSTS.find(g => g.id === ghost.id);
              if (initialGhost) {
                ghost.position = { ...initialGhost.position };
              }
            } else {
              // Pacman dies
              collision = true;
            }
          }
        });

        if (collision) {
          setGameState(s => {
            const newLives = s.lives - 1;
            if (newLives <= 0) {
              return { ...s, lives: 0, gameOver: true };
            } else {
              // Reset positions
              setPacmanPosition(INITIAL_PACMAN_POSITION);
              setPacmanDirection(Direction.NONE);
              setNextDirection(Direction.NONE);
              setGhosts(JSON.parse(JSON.stringify(INITIAL_GHOSTS)));
              return { ...s, lives: newLives };
            }
          });
        }

        return newGhosts;
      });

      // Check win condition
      if (countRemainingPellets(maze) === 0) {
        setGameState(prev => ({ ...prev, won: true }));
      }
    }, GAME_SPEED);

    return () => clearInterval(gameLoop);
  }, [pacmanPosition, pacmanDirection, nextDirection, ghosts, maze, gameState.paused, gameState.gameOver, gameState.won]);

  // Cleanup frightened timer
  useEffect(() => {
    return () => {
      if (frightenedTimerRef.current) {
        clearTimeout(frightenedTimerRef.current);
      }
    };
  }, []);

  const getPacmanRotation = () => {
    switch (pacmanDirection) {
      case Direction.UP: return 'rotate(-90deg)';
      case Direction.DOWN: return 'rotate(90deg)';
      case Direction.LEFT: return 'rotate(180deg)';
      case Direction.RIGHT: return 'rotate(0deg)';
      default: return 'rotate(0deg)';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black p-8">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold text-yellow-400 mb-4">PACMAN</h1>
        <div className="flex gap-8 text-white text-xl">
          <div>Score: <span className="text-yellow-400">{gameState.score}</span></div>
          <div>Lives: <span className="text-red-500">{'❤️'.repeat(gameState.lives)}</span></div>
          <div>Level: <span className="text-green-400">{gameState.level}</span></div>
        </div>
      </div>

      <div
        className="relative bg-black border-4 border-blue-600"
        style={{
          width: MAZE[0].length * CELL_SIZE,
          height: MAZE.length * CELL_SIZE,
        }}
      >
        {/* Render maze */}
        {maze.map((row, y) =>
          row.map((cell, x) => (
            <div
              key={`${x}-${y}`}
              className="absolute"
              style={{
                left: x * CELL_SIZE,
                top: y * CELL_SIZE,
                width: CELL_SIZE,
                height: CELL_SIZE,
              }}
            >
              {cell === CellType.WALL && (
                <div className="w-full h-full bg-blue-600 border border-blue-700" />
              )}
              {cell === CellType.PELLET && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-yellow-200 rounded-full" />
                </div>
              )}
              {cell === CellType.POWER_PELLET && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-3 h-3 bg-yellow-200 rounded-full animate-pulse" />
                </div>
              )}
            </div>
          ))
        )}

        {/* Render Pacman */}
        <div
          className="absolute transition-all duration-100"
          style={{
            left: pacmanPosition.x * CELL_SIZE,
            top: pacmanPosition.y * CELL_SIZE,
            width: CELL_SIZE,
            height: CELL_SIZE,
            transform: getPacmanRotation(),
          }}
        >
          <div className="w-full h-full flex items-center justify-center">
            <div
              className="relative bg-yellow-400 rounded-full"
              style={{
                width: CELL_SIZE - 4,
                height: CELL_SIZE - 4,
                clipPath: mouthOpen
                  ? 'polygon(100% 50%, 50% 0, 0 0, 0 100%, 50% 100%)'
                  : 'circle(50%)',
              }}
            />
          </div>
        </div>

        {/* Render ghosts */}
        {ghosts.map(ghost => (
          <div
            key={ghost.id}
            className="absolute transition-all duration-100"
            style={{
              left: ghost.position.x * CELL_SIZE,
              top: ghost.position.y * CELL_SIZE,
              width: CELL_SIZE,
              height: CELL_SIZE,
            }}
          >
            <div className="w-full h-full flex items-center justify-center">
              <div
                className="relative"
                style={{
                  width: CELL_SIZE - 4,
                  height: CELL_SIZE - 4,
                  backgroundColor: ghost.frightened ? '#0000FF' : ghost.color,
                  borderRadius: '50% 50% 0 0',
                }}
              >
                {/* Ghost eyes */}
                {!ghost.frightened && (
                  <>
                    <div
                      className="absolute bg-white rounded-full"
                      style={{
                        width: 4,
                        height: 4,
                        top: 4,
                        left: 4,
                      }}
                    >
                      <div
                        className="absolute bg-black rounded-full"
                        style={{
                          width: 2,
                          height: 2,
                          top: 1,
                          left: 1,
                        }}
                      />
                    </div>
                    <div
                      className="absolute bg-white rounded-full"
                      style={{
                        width: 4,
                        height: 4,
                        top: 4,
                        right: 4,
                      }}
                    >
                      <div
                        className="absolute bg-black rounded-full"
                        style={{
                          width: 2,
                          height: 2,
                          top: 1,
                          left: 1,
                        }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Game Over overlay */}
        {(gameState.gameOver || gameState.won) && (
          <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-4">
                {gameState.won ? (
                  <span className="text-green-400">YOU WIN!</span>
                ) : (
                  <span className="text-red-500">GAME OVER</span>
                )}
              </h2>
              <p className="text-white text-2xl mb-4">
                Final Score: {gameState.score}
              </p>
              <button
                onClick={resetGame}
                className="bg-yellow-400 text-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-300 transition"
              >
                Play Again (R)
              </button>
            </div>
          </div>
        )}

        {/* Paused overlay */}
        {gameState.paused && !gameState.gameOver && !gameState.won && (
          <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-yellow-400">PAUSED</h2>
              <p className="text-white mt-2">Press SPACE to continue</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 text-white text-center">
        <div className="mb-2">
          <strong>Controls:</strong> Arrow Keys or WASD to move
        </div>
        <div className="flex gap-4 justify-center text-sm">
          <div>SPACE - Pause</div>
          <div>R - Restart</div>
        </div>
      </div>
    </div>
  );
}
