import { useState, useEffect } from "react";
import "./App.css";

const BASE_URL = "http://localhost:5000";

const KEY_ROWS = [
  "QWERTYUIOP",
  "ASDFGHJKL",
  "ZXCVBNM"
];

const WIN_LINES = [
  "Genius! 🧠",
  "Word Master! 🔥",
  "Impressive! 🎯",
  "That was clean 😎",
  "You nailed it! 💯"
];

export default function App() {

  /* USER */
  const [user, setUser] = useState(null);
  const [streak, setStreak] = useState(0);
  const [wins, setWins] = useState(0);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  /* GAME */
  const createGrid = () => Array(6).fill(null).map(() => Array(5).fill(""));

  const [grid, setGrid] = useState(createGrid());
  const [colors, setColors] = useState(createGrid());
  const [keyColors, setKeyColors] = useState({});
  const [row, setRow] = useState(0);
  const [col, setCol] = useState(0);
  const [target, setTarget] = useState("");
  const [message, setMessage] = useState("");
  const [gameOver, setGameOver] = useState(false);

  /* LOAD USER */
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("wordleUser"));
    if (saved) {
      setUser(saved.username);
      setStreak(saved.streak);
      setWins(saved.wins || 0);
    }
  }, []);

  const login = (name) => {
    if (!name) return;

    const data = {
      username: name,
      streak: 1,
      wins: 0,
      lastLogin: new Date().toDateString()
    };

    localStorage.setItem("wordleUser", JSON.stringify(data));
    setUser(name);
    setStreak(1);
    setWins(0);
  };

  const logout = () => {
    localStorage.removeItem("wordleUser");
    setUser(null);
  };

  /* FETCH WORD */
  const fetchWord = () => {
    fetch(`${BASE_URL}/api/get-word`)
      .then(res => res.json())
      .then(data => setTarget(data.word));
  };

  useEffect(() => {
    if (user) fetchWord();
  }, [user]);

  /* RESET */
  const resetGame = () => {
    setGrid(createGrid());
    setColors(createGrid());
    setKeyColors({});
    setRow(0);
    setCol(0);
    setMessage("");
    setGameOver(false);
    fetchWord();
  };

  /* KEY COLOR */
  const updateKeyColor = (letter, color) => {
    setKeyColors(prev => {
      const priority = { green: 3, yellow: 2, gray: 1 };
      const prevColor = prev[letter];
      if (!prevColor || priority[color] > priority[prevColor]) {
        return { ...prev, [letter]: color };
      }
      return prev;
    });
  };

  /* INPUT */
  const handleKey = async (key) => {

    if (gameOver || !user) return;

    if (key.length === 1 && /[a-z]/i.test(key)) {
      if (col < 5) {
        setGrid(prev => {
          const g = prev.map(r => [...r]);
          g[row][col] = key.toUpperCase();
          return g;
        });
        setCol(c => c + 1);
      }
    }

    else if (key === "Backspace") {
      if (col > 0) {
        setGrid(prev => {
          const g = prev.map(r => [...r]);
          g[row][col - 1] = "";
          return g;
        });
        setCol(c => c - 1);
      }
    }

    else if (key === "Enter") {

      if (col !== 5) {
        setMessage("Enter full word");
        return;
      }

      const guess = grid[row].join("");

      const res = await fetch(`${BASE_URL}/api/check-word`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ guess })
      });

      const data = await res.json();

      if (!data.valid) {
        setMessage("Not in dictionary ❌");
        return;
      }

      const newColors = colors.map(r => [...r]);
      const targetArr = target.split("");

      for (let i = 0; i < 5; i++) {
        if (guess[i] === target[i]) {
          newColors[row][i] = "green";
          targetArr[i] = null;
          updateKeyColor(guess[i], "green");
        }
      }

      for (let i = 0; i < 5; i++) {
        if (newColors[row][i]) continue;

        const idx = targetArr.indexOf(guess[i]);

        if (idx !== -1) {
          newColors[row][i] = "yellow";
          targetArr[idx] = null;
          updateKeyColor(guess[i], "yellow");
        } else {
          newColors[row][i] = "gray";
          updateKeyColor(guess[i], "gray");
        }
      }

      setColors(newColors);

      if (guess === target) {
        const line = WIN_LINES[Math.floor(Math.random() * WIN_LINES.length)];
        setMessage(line);

        const updated = JSON.parse(localStorage.getItem("wordleUser"));
        updated.wins += 1;
        localStorage.setItem("wordleUser", JSON.stringify(updated));
        setWins(updated.wins);

        setGameOver(true);
        return;
      }

      if (row === 5) {
        setMessage(`Game Over! ${target}`);
        setGameOver(true);
        return;
      }

      setRow(r => r + 1);
      setCol(0);
      setMessage("");
    }
  };

  useEffect(() => {
    const listener = (e) => handleKey(e.key);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });

  /* LOGIN UI */
  if (!user) {
    let name = "";
    return (
      <div className="login">
        <h1>WORDLE</h1>
        <input onChange={e => name = e.target.value} placeholder="Username"/>
        <button onClick={() => login(name)}>Start 🚀</button>
      </div>
    );
  }

  return (
    <div className="app">

      {/* TOP BAR */}
      <div className="topbar">
        <button onClick={logout}>Sign Out</button>
        <button onClick={() => setShowLeaderboard(true)}>Leaderboard 🏆</button>
      </div>

      <h1>WORDLE</h1>

      {/* PROFILE */}
      <div className="profile">
        <div className="avatar">{user[0]}</div>
        <div>
          <div className="username">{user}</div>
          <div className="streak">🔥 {streak} | 🏆 {wins} wins</div>
        </div>
      </div>

      {message && <p className="message">{message}</p>}

      {/* GRID */}
      <div className="grid">
        {grid.map((r, i) => (
          <div key={i} className="row">
            {r.map((c, j) => (
              <div key={j} className={`box ${colors[i][j]}`}>
                {c}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* KEYBOARD */}
      <div className="keyboard">
        {KEY_ROWS.map((rowKeys, i) => (
          <div key={i} className="key-row">
            {i === 2 && <div className="key enter" onClick={()=>handleKey("Enter")}>Enter</div>}
            {rowKeys.split("").map(k => (
              <div key={k} className={`key ${keyColors[k] || ""}`} onClick={()=>handleKey(k)}>
                {k}
              </div>
            ))}
            {i === 2 && <div className="key back" onClick={()=>handleKey("Backspace")}>⌫</div>}
          </div>
        ))}
      </div>

      <button className="reset" onClick={resetGame}>New Game 🔄</button>

      {/* LEADERBOARD */}
      {showLeaderboard && (
        <div className="modal">
          <div className="modal-content">
            <h2>Leaderboard</h2>
            <p>{user} — {wins} wins</p>
            <button onClick={() => setShowLeaderboard(false)}>Close</button>
          </div>
        </div>
      )}

    </div>
  );
}