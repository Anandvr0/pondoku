
import { useState } from 'react'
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

// The two frogs that are already placed as puzzle clues.
const startingFrogs = [10, 15]

// The complete solution for this level.
const solution = [0, 10, 15, 26, 30, 41, 46]

const initialGame = {
  frogs: [...startingFrogs],
  notes: [],
  lives: 3,
  message: 'Find a peaceful home for the remaining frogs.',
  won: false,
}

function App() {
  const [game, setGame] = useState(initialGame)
  const [history, setHistory] = useState([])
  const [noteMode, setNoteMode] = useState(false)
  const [heartAnimation, setHeartAnimation] = useState(0)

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

  const handleCellClick = (index) => {
    if (game.won || game.lives === 0) return

    // Fixed puzzle clues cannot be removed.
    if (startingFrogs.includes(index)) return

    // Remove a frog if its cell is clicked again.
    if (game.frogs.includes(index)) {
      saveHistory()
      setGame(prev => ({
        ...prev,
        frogs: prev.frogs.filter(cell => cell !== index),
        message: 'The frog hopped away!',
      }))
      return
    }

    // Note mode: mark or unmark an empty cell.
    if (noteMode) {
      saveHistory()
      setGame(prev => ({
        ...prev,
        notes: prev.notes.includes(index)
          ? prev.notes.filter(cell => cell !== index)
          : [...prev.notes, index],
      }))
      return
    }

    const row = Math.floor(index / 7)
    const col = index % 7
    const region = regions[index]

    // Check existing frogs for rule violations.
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
    setGame(initialGame)
    setHistory([])
    setNoteMode(false)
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
          <span>🌼</span> LEVEL 01
        </div>
      </header>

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
            <strong>Pond perfectly solved!</strong>
            <span>🐸</span>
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
            className={`control-button ${noteMode ? 'active' : ''}`}
            onClick={() => setNoteMode(prev => !prev)}
            disabled={game.won || game.lives === 0}
          >
            <span>✕</span>
            {noteMode ? 'Notes ON' : 'Notes'}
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
          {noteMode
            ? 'Tap a water tile to mark or remove a note.'
            : 'Tap a water tile to place or remove a frog.'}
        </p>
      </section>

      <footer className="footer">
        <span>🌿</span> Take your time. Enjoy the quiet pond. <span>🌿</span>
      </footer>
    </main>
  )
}

export default App
