import 'dotenv/config';
import express from "express";
import db from "./db/client.js"; // connects to your db
const app = express();

app.use(express.json()); // to parse JSON bodies

// === /tracks routes ===
app.get("/tracks", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM tracks");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tracks" });
  }
});

app.get("/tracks/:id", async (req, res) => {
  const id = req.params.id;

  if (isNaN(Number(id))) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    const result = await db.query("SELECT * FROM tracks WHERE id = $1", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Track not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch track" });
  }
});

// === /playlists routes ===
app.get("/playlists", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM playlists");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch playlists" });
  }
});

app.post("/playlists", async (req, res) => {
  if (!req.body) {
    return res.status(400).json({ error: "Request body is required" });
  }

  const { name, description } = req.body;

  if (!name || !description) {
    return res.status(400).json({ error: "Name and description are required" });
  }

  try {
    const result = await db.query(
      "INSERT INTO playlists (name, description) VALUES ($1, $2) RETURNING *",
      [name, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to create playlist" });
  }
});

app.get("/playlists/:id", async (req, res) => {
  const id = req.params.id;

  if (isNaN(Number(id))) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    const result = await db.query("SELECT * FROM playlists WHERE id = $1", [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch playlist" });
  }
});

app.get("/playlists/:id/tracks", async (req, res) => {
  const id = req.params.id;

  if (isNaN(Number(id))) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  // Check if playlist exists
  try {
    const playlistCheck = await db.query("SELECT 1 FROM playlists WHERE id = $1", [id]);
    if (playlistCheck.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const result = await db.query(`
      SELECT t.* FROM playlists_tracks pt
      JOIN tracks t ON pt.track_id = t.id
      WHERE pt.playlist_id = $1
    `, [id]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch tracks for playlist" });
  }
});

app.post("/playlists/:id/tracks", async (req, res) => {
  const playlistId = req.params.id;

  if (isNaN(Number(playlistId))) {
    return res.status(400).json({ error: "Invalid playlist ID" });
  }

  if (!req.body) {
    return res.status(400).json({ error: "Request body is required" });
  }

  const { trackId } = req.body;

  if (!trackId || isNaN(Number(trackId))) {
    return res.status(400).json({ error: "Valid trackId required" });
  }

  try {
    // Check if playlist exists
    const playlistCheck = await db.query("SELECT 1 FROM playlists WHERE id = $1", [playlistId]);
    if (playlistCheck.rows.length === 0) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    // Check if track exists
    const trackCheck = await db.query("SELECT 1 FROM tracks WHERE id = $1", [trackId]);
    if (trackCheck.rows.length === 0) {
      return res.status(400).json({ error: "Track not found" });
    }

    // Check if track is already in playlist
    const existing = await db.query(
      "SELECT 1 FROM playlists_tracks WHERE playlist_id = $1 AND track_id = $2",
      [playlistId, trackId]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "Track already in playlist" });
    }

    const result = await db.query(
      "INSERT INTO playlists_tracks (playlist_id, track_id) VALUES ($1, $2) RETURNING *",
      [playlistId, trackId]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Failed to add track to playlist" });
  }
});

// Global error handler middleware
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Duplicate entry' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Foreign key violation' });
  }
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
