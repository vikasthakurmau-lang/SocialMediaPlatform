const express = require("express");
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/suggestions", requireAuth, async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT u.id, u.name, u.username,
       EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) AS following
       FROM users u WHERE u.id <> ?
       ORDER BY u.created_at DESC LIMIT 12`,
      [req.session.user.id, req.session.user.id]
    );
    res.json({ users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load people." });
  }
});

router.post("/:id/follow", requireAuth, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (!targetId || targetId === req.session.user.id) {
      return res.status(400).json({ message: "You cannot follow this account." });
    }

    const [existing] = await db.query(
      "SELECT id FROM follows WHERE follower_id = ? AND following_id = ?",
      [req.session.user.id, targetId]
    );

    if (existing.length) {
      await db.query(
        "DELETE FROM follows WHERE follower_id = ? AND following_id = ?",
        [req.session.user.id, targetId]
      );
      return res.json({ following: false, message: "Unfollowed." });
    }

    await db.query(
      "INSERT INTO follows (follower_id, following_id) VALUES (?, ?)",
      [req.session.user.id, targetId]
    );
    res.json({ following: true, message: "Now following this user." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update follow." });
  }
});

router.get("/profile/:username", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.username, u.bio, u.created_at,
       (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS post_count,
       (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS followers_count,
       (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) AS following_count
       FROM users u WHERE u.username = ?`,
      [req.params.username]
    );
    if (!rows.length) return res.status(404).json({ message: "User not found." });
    res.json({ profile: rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load profile." });
  }
});

router.put("/profile", requireAuth, async (req, res) => {
  try {
    const bio = (req.body.bio || "").trim().slice(0, 160);
    await db.query("UPDATE users SET bio = ? WHERE id = ?", [bio, req.session.user.id]);
    res.json({ message: "Profile updated." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update profile." });
  }
});

module.exports = router;
