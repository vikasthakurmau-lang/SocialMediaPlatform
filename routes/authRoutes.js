const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../config/db");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const [existing] = await db.query(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [email.trim().toLowerCase(), username.trim().toLowerCase()]
    );
    if (existing.length) {
      return res.status(409).json({ message: "Email or username is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (name, username, email, password_hash) VALUES (?, ?, ?, ?)",
      [name.trim(), username.trim().toLowerCase(), email.trim().toLowerCase(), passwordHash]
    );

    req.session.user = {
      id: result.insertId,
      name: name.trim(),
      username: username.trim().toLowerCase()
    };
    res.status(201).json({ message: "Account created successfully.", user: req.session.user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create account." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [rows] = await db.query(
      "SELECT id, name, username, email, password_hash FROM users WHERE email = ?",
      [email.trim().toLowerCase()]
    );
    if (!rows.length) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    req.session.user = { id: user.id, name: user.name, username: user.username };
    res.json({ message: "Login successful.", user: req.session.user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not log in." });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out successfully." });
  });
});

router.get("/me", (req, res) => {
  res.json({ user: req.session.user || null });
});

module.exports = router;
