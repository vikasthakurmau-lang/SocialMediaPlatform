const express = require("express");
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const viewerId = req.session.user ? req.session.user.id : 0;
    const [posts] = await db.query(
      `SELECT p.id, p.content, p.created_at, u.id AS user_id, u.name, u.username,
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
        EXISTS(SELECT 1 FROM likes mine WHERE mine.post_id = p.id AND mine.user_id = ?) AS liked_by_me
       FROM posts p JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC`,
      [viewerId]
    );
    res.json({ posts });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load posts." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const content = (req.body.content || "").trim();
    if (!content) return res.status(400).json({ message: "Write something before posting." });
    if (content.length > 1000) return res.status(400).json({ message: "Post must be 1000 characters or fewer." });

    const [result] = await db.query(
      "INSERT INTO posts (user_id, content) VALUES (?, ?)",
      [req.session.user.id, content]
    );
    res.status(201).json({ message: "Post published.", postId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not publish post." });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM posts WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Post not found or not yours." });
    res.json({ message: "Post deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete post." });
  }
});

router.post("/:id/like", requireAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const [existing] = await db.query(
      "SELECT id FROM likes WHERE post_id = ? AND user_id = ?",
      [postId, req.session.user.id]
    );

    if (existing.length) {
      await db.query("DELETE FROM likes WHERE post_id = ? AND user_id = ?", [postId, req.session.user.id]);
      return res.json({ liked: false, message: "Like removed." });
    }

    await db.query("INSERT INTO likes (post_id, user_id) VALUES (?, ?)", [postId, req.session.user.id]);
    res.json({ liked: true, message: "Post liked." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update like." });
  }
});

router.get("/:id/comments", async (req, res) => {
  try {
    const [comments] = await db.query(
      `SELECT c.id, c.content, c.created_at, u.name, u.username
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ? ORDER BY c.created_at ASC`,
      [req.params.id]
    );
    res.json({ comments });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load comments." });
  }
});

router.post("/:id/comments", requireAuth, async (req, res) => {
  try {
    const content = (req.body.content || "").trim();
    if (!content) return res.status(400).json({ message: "Comment cannot be empty." });
    if (content.length > 500) return res.status(400).json({ message: "Comment must be 500 characters or fewer." });

    await db.query(
      "INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)",
      [req.params.id, req.session.user.id, content]
    );
    res.status(201).json({ message: "Comment added." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not add comment." });
  }
});

module.exports = router;
