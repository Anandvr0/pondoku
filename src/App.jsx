
import { useState, useRef, useEffect } from 'react'
import './App.css'

// Seven connected regions, each containing seven cells.
const regions = [
  1, 1, 1, 1, 5, 5, 5,
  1, 1, 1, 5, 5, 5, 5,
  2, 2, 2, 6, 6, 6, 6,
  2, 2, 2, 2, 6, 6, 6,
  3, 4, 4, 4, 0, 0, 0,
  3, 4, 4, 4, 4, 0, 0,
  3, 3, 3, 3, 3, 0, 0,
]

const levels = [
  {
    name: 'Level 01',
    startingFrogs: [10, 15],
    solution: [0, 10, 15, 26, 30, 41, 46],
  },
  {
    name: 'Level 02',
    startingFrogs: [10, 43],
    solution: [0, 10, 19, 23, 34, 39, 43],
  },
]

const createInitialGame = (level) => ({
  frogs: [...level.startingFrogs],
  notes: [],
  lives: 3,
  message: 'Find a peaceful home for the remaining frogs.',
  won: false,
})

const loadProgress = () => {
  try {
    const saved = localStorage.getItem('pondoku-progress')

    if (!saved) {
      return {
        levelIndex: 0,
        unlockedLevels: [0],
        completedLevels: [],
      }
    }

    const progress = JSON.parse(saved)

    const validLevels = (values) =>
      Array.isArray(values)
        ? values.filter(
          index =>
            Number.isInteger(index) &&
            index >= 0 &&
            index < levels.length
        )
        : []

    const unlockedLevels = [
      0,
      ...validLevels(progress.unlockedLevels),
    ]

    const completedLevels = validLevels(progress.completedLevels)

    return {
      levelIndex:
        unlockedLevels.includes(progress.levelIndex)
          ? progress.levelIndex
          : 0,
      unlockedLevels,
      completedLevels,
      game: progress.game ?? null,
    }
  } catch {
    return {
      levelIndex: 0,
      unlockedLevels: [0],
      completedLevels: [],
    }
  }
}

function App() {
  const [initialProgress] = useState(loadProgress)

  const [levelIndex, setLevelIndex] = useState(initialProgress.levelIndex)

  const [unlockedLevels, setUnlockedLevels] = useState(
    initialProgress.unlockedLevels
  )

  const [completedLevels, setCompletedLevels] = useState(
    initialProgress.completedLevels
  )

  const currentLevel = levels[levelIndex]
  const startingFrogs = currentLevel.startingFrogs
  const solution = currentLevel.solution

  const [game, setGame] = useState(() => {
    const savedGame = initialProgress.game

    if (
      savedGame &&
      Array.isArray(savedGame.frogs) &&
      Array.isArray(savedGame.notes) &&
      savedGame.frogs.length <= 7 &&
      savedGame.notes.length <= 49 &&
      savedGame.frogs.every(
        cell => Number.isInteger(cell) && cell >= 0 && cell < 49
      ) &&
      savedGame.notes.every(
        cell => Number.isInteger(cell) && cell >= 0 && cell < 49
      ) &&
      new Set(savedGame.frogs).size === savedGame.frogs.length &&
      new Set(savedGame.notes).size === savedGame.notes.length &&
      savedGame.frogs.every(cell => !savedGame.notes.includes(cell)) &&
      levels[initialProgress.levelIndex].startingFrogs.every(
        cell => savedGame.frogs.includes(cell)
      ) &&
      Number.isInteger(savedGame.lives) &&
      savedGame.lives >= 0 &&
      savedGame.lives <= 3 &&
      typeof savedGame.won === 'boolean'
    ) {
      return savedGame
    }

    return createInitialGame(levels[initialProgress.levelIndex])
  })
  const [history, setHistory] = useState([])
  const [heartAnimation, setHeartAnimation] = useState(0)

  const clickTimer = useRef(null)

  useEffect(() => {
    return () => clearTimeout(clickTimer.current)
  }, [])

  useEffect(() => {
    if (!game.won) return

    setCompletedLevels(prev =>
      prev.includes(levelIndex) ? prev : [...prev, levelIndex]
    )

    const nextIndex = levelIndex + 1

    if (nextIndex < levels.length) {
      setUnlockedLevels(prev =>
        prev.includes(nextIndex) ? prev : [...prev, nextIndex]
      )
    }
  }, [game.won, levelIndex])

  useEffect(() => {
    const progress = {
      levelIndex,
      unlockedLevels,
      completedLevels,
      game,
    }

    localStorage.setItem(
      'pondoku-progress',
      JSON.stringify(progress)
    )
  }, [levelIndex, unlockedLevels, completedLevels, game])

  const saveHistory = () => {
    setHistory(prev => [
      ...prev,
      {
        frogs: [...game.frogs],
        notes: [...game.notes],
        lives: game.lives,
        message: game.message,
        won: game.won,
      },
    ])
  }

  // Single-click: toggle a note after a short delay.
  const handleCellClick = (index) => {
    if (game.won || game.lives === 0) return

    clearTimeout(clickTimer.current)

    clickTimer.current = setTimeout(() => {
      // Don't add notes to cells containing frogs.
      if (
        startingFrogs.includes(index) ||
        game.frogs.includes(index)
      ) return

      saveHistory()

      setGame(prev => ({
        ...prev,
        notes: prev.notes.includes(index)
          ? prev.notes.filter(cell => cell !== index)
          : [...prev.notes, index],
      }))
    }, 250)
  }

  // Double-click: cancel the pending note and handle the frog.
  const handleCellDoubleClick = (index) => {
    clearTimeout(clickTimer.current)

    if (game.won || game.lives === 0) return

    // Fixed frogs cannot be removed.
    if (startingFrogs.includes(index)) return

    // Double-clicking an existing frog removes it.
    if (game.frogs.includes(index)) {
      saveHistory()

      setGame(prev => ({
        ...prev,
        frogs: prev.frogs.filter(cell => cell !== index),
        message: 'The frog hopped away!',
      }))

      return
    }

    const row = Math.floor(index / 7)
    const col = index % 7
    const region = regions[index]

    const conflict = game.frogs.some(frog => {
      const frogRow = Math.floor(frog / 7)
      const frogCol = frog % 7

      const sameRow = frogRow === row
      const sameColumn = frogCol === col
      const sameRegion = regions[frog] === region

      const touchingDiagonally =
        Math.abs(frogRow - row) === 1 &&
        Math.abs(frogCol - col) === 1

      return sameRow || sameColumn || sameRegion || touchingDiagonally
    })

    // Invalid placement.
    if (conflict) {
      saveHistory()

      const remainingLives = game.lives - 1

      setHeartAnimation(prev => prev + 1)

      setGame(prev => ({
        ...prev,
        lives: remainingLives,
        message: remainingLives === 0
          ? 'Oh no! The frogs need a fresh start.'
          : 'Not quite! That spot breaks a pond rule.',
      }))

      return
    }

    // Valid placement.
    saveHistory()

    const newFrogs = [...game.frogs, index]
    const won = solution.every(cell => newFrogs.includes(cell))

    setGame(prev => ({
      ...prev,
      frogs: newFrogs,
      notes: prev.notes.filter(cell => cell !== index),
      won,
      message: won
        ? 'Wonderful! Every frog found its home! 🎉'
        : 'Lovely! A frog found its lily pad.',
    }))
  }

  const undo = () => {
    if (history.length === 0) return

    const previous = history[history.length - 1]

    setGame(previous)
    setHistory(prev => prev.slice(0, -1))
  }

  const restart = () => {
    setGame(createInitialGame(currentLevel))
    setHistory([])
    setHeartAnimation(0)
  }

  const nextLevel = () => {
    if (levelIndex >= levels.length - 1) return

    const nextIndex = levelIndex + 1

    setUnlockedLevels(prev =>
      prev.includes(nextIndex) ? prev : [...prev, nextIndex]
    )

    setLevelIndex(nextIndex)
    setGame(createInitialGame(levels[nextIndex]))
    setHistory([])
    setHeartAnimation(0)
  }

  const selectLevel = (index) => {
    if (!unlockedLevels.includes(index)) return

    setLevelIndex(index)
    setGame(createInitialGame(levels[index]))
    setHistory([])
    setHeartAnimation(0)
  }

  const showHint = () => {
    if (game.won || game.lives === 0) return

    setGame(prev => ({
      ...prev,
      message: 'Look for a region, row and column without a frog.',
    }))
  }

  return (
    <main className="pond-page">
      <div className="pond-decoration plant-left">🌿</div>
      <div className="pond-decoration plant-right">🪷</div>
      <div className="pond-decoration plant-bottom">🌱</div>

      <header className="top-bar">
        <div className="brand">
          <span className="brand-icon">🐸</span>
          <div>
            <h1>Pondoku</h1>
            <p>A little puzzle in a quiet pond</p>
          </div>
        </div>

        <div className="level-badge">
          <span>🌼</span> {currentLevel.name.toUpperCase()}
        </div>
      </header>

      <div className="level-selector">
        {levels.map((level, index) => (
          <button
            key={index}
            className={`level-button ${levelIndex === index ? 'active' : ''
              }`}
            disabled={!unlockedLevels.includes(index)}
            onClick={() => selectLevel(index)}
          >
            {!unlockedLevels.includes(index)
              ? `🔒 ${level.name}`
              : completedLevels.includes(index)
                ? `✓ ${level.name}`
                : level.name}
          </button>
        ))}
      </div>

      <section className="game-container">
        <div className="game-heading">
          <div>
            <h2>Welcome to the pond</h2>
            <p>Find a home for every little frog.</p>
          </div>

          <div className="hearts">
            {[1, 2, 3].map(heart => (
              <span
                key={heart}
                className={heart > game.lives ? 'heart-lost' : ''}
              >
                ♥
              </span>
            ))}
          </div>
        </div>

        <div className="progress-section">
          <div className="progress-label">
            <span>Frogs placed</span>
            <span>{game.frogs.length} / 7</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${game.frogs.length / 7 * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="pond-board">
          {heartAnimation > 0 && (
            <div
              key={heartAnimation}
              className="heart-break-animation"
              aria-hidden="true"
            >
              <span className="whole-heart">❤️</span>
              <span className="broken-heart">💔</span>
            </div>
          )}
          <div className="water-shimmer shimmer-one" />
          <div className="water-shimmer shimmer-two" />

          <div className="puzzle-grid">
            {regions.map((region, index) => (
              <button
                key={index}
                className={`puzzle-cell region-${region} ${startingFrogs.includes(index) ? 'fixed-cell' : ''
                  }`}
                onClick={() => handleCellClick(index)}
                onDoubleClick={() => handleCellDoubleClick(index)}
                disabled={game.won || game.lives === 0}
                aria-label={`Row ${Math.floor(index / 7) + 1}, column ${index % 7 + 1}`}
              >
                {game.frogs.includes(index) && (
                  <span className={`lily-pad frog ${startingFrogs.includes(index) ? 'fixed-frog' : ''
                    }`}>
                    🐸
                  </span>
                )}

                {game.notes.includes(index) && (
                  <span className="note-mark">×</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <p className="game-message">{game.message}</p>

        {game.won && (
          <div className="win-message">
            <span>🌸</span>
            <strong>
              {levelIndex === levels.length - 1
                ? 'All available levels completed!'
                : 'Level completed!'}
            </strong>
            <span>🐸</span>

            {levelIndex < levels.length - 1 && (
              <button onClick={nextLevel}>
                Next Level →
              </button>
            )}
          </div>
        )}

        {game.lives === 0 && (
          <div className="win-message">
            <strong>Game over!</strong>
            <button onClick={restart}>Try again</button>
          </div>
        )}

        <div className="controls">
          <button
            className="control-button"
            onClick={undo}
            disabled={history.length === 0}
          >
            <span>↶</span>
            Undo
          </button>

          <button
            className="control-button"
            onClick={showHint}
            disabled={game.won || game.lives === 0}
          >
            <span>💡</span>
            Hint
          </button>

          <button className="control-button" onClick={restart}>
            <span>⟳</span>
            Restart
          </button>
        </div>

        <p className="instructions">
          Single-click to add a note · Double-click to place or remove a frog.
        </p>
      </section>

      <footer className="footer">
        <span>🌿</span> Take your time. Enjoy the quiet pond. <span>🌿</span>
      </footer>
    </main>
  )
}

export default App
