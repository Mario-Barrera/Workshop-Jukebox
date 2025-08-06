import 'dotenv/config';
import db from "#db/client";

await db.connect();
await seed();
await db.end();
console.log("🌱 Database seeded.");

async function seed() {
  await db.query("DELETE FROM playlists_tracks");
  await db.query("DELETE FROM playlists");
  await db.query("DELETE FROM tracks");

  const trackRes = await db.query(`
  INSERT INTO tracks (name, duration_ms)
  VALUES
    ('Surrender To Me', 215000),
    ('Give It to Me Baby', 210000),
    ('Mary Jane', 200000),
    ('Tango', 195000),
    ('Found Your Love (feat. Diamond)', 200000),
    ('Don''t Stop ''Til You Get Enough', 220000),
    ('Tell Me The Truth', 205000),
    ('Just the Way You Are', 230000),
    ('Sara Smile', 225000),
    ('Piano Man', 240000),
    ('Just the Two of Us', 210000),
    ('My Life', 235000),
    ('For Once in My Life', 200000),
    ('Don''t You (Forget About Me)', 245000),
    ('Take On Me', 215000),
    ('Don''t Change', 195000),
    ('Sweet Dreams (Are Made of This)', 210000),
    ('I Love Rock ''N Roll', 205000),
    ('Pour Some Sugar On Me', 250000),
    ('Shout', 230000)
  RETURNING id
`);

  const trackIds = trackRes.rows.map(row => row.id);

  const playlistRes = await db.query(`
    INSERT INTO playlists (name, description)
    VALUES
      ('Chill Hits', 'Relax and unwind with smooth tunes.'),
      ('Focus Mode', 'Music to keep you in the zone.'),
      ('Workout Pump', 'High-energy tracks to fuel your workout.'),
      ('Late Night', 'Perfect for after hours.'),
      ('Nature Walks', 'Sounds of the forest and beyond.'),
      ('Coding Flow', 'Boost your productivity.'),
      ('Lo-Fi Vibes', 'Mellow beats for background listening.'),
      ('Jazz Lounge', 'Smooth and classic jazz.'),
      ('Upbeat Mix', 'Get in a good mood.'),
      ('Indie Discoveries', 'Fresh tracks from rising artists.')
    RETURNING id
  `);
  const playlistIds = playlistRes.rows.map(row => row.id);

  // Create at least 15 playlist-track pairs
  const inserts = [];
  for (let i = 0; i < 15; i++) {
    const playlistId = playlistIds[i % playlistIds.length];
    const trackId = trackIds[i];
    inserts.push(`(${playlistId}, ${trackId})`);
  }

  await db.query(`
    INSERT INTO playlists_tracks (playlist_id, track_id)
    VALUES ${inserts.join(", ")}
  `);
}
