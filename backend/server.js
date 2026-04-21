const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

/* LOAD ANSWERS */
const answers = fs
  .readFileSync("answers.txt", "utf-8")
  .split(/\r?\n/)
  .map(w => w.trim().toUpperCase())
  .filter(w => w.length === 5);

/* LOAD DICTIONARY */
const dictionary = fs
  .readFileSync("dictionary.txt", "utf-8")
  .split(/\r?\n/)
  .map(w => w.trim().toUpperCase())
  .filter(w => w.length === 5);

console.log("Answers:", answers.length);
console.log("Dictionary:", dictionary.length);

/* ROUTES */

app.get("/api/get-word", (req, res) => {
  const word = answers[Math.floor(Math.random() * answers.length)];
  res.json({ word });
});

app.post("/api/check-word", (req, res) => {
  const guess = req.body.guess.toUpperCase();
  res.json({ valid: dictionary.includes(guess) });
});

app.listen(5000, () => console.log("🚀 Server running"));