const pool = require('../../infrastructure/db/postgres');

async function createMatch({
  homeTeam,
  awayTeam,
  stadiumName,
  matchDate,
  status,
}) {
  const query = `
    INSERT INTO matches (home_team, away_team, stadium_name, match_date, status)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, home_team, away_team, stadium_name, match_date, status, created_at
  `;

  const values = [homeTeam, awayTeam, stadiumName, matchDate, status];

  const { rows } = await pool.query(query, values);
  return rows[0];
}

async function findAllMatches() {
  const query = `
    SELECT id, home_team, away_team, stadium_name, match_date, status, created_at
    FROM matches
    ORDER BY match_date ASC
  `;

  const { rows } = await pool.query(query);
  return rows;
}

async function findMatchById(matchId) {
  const query = `
    SELECT id, home_team, away_team, stadium_name, match_date, status, created_at
    FROM matches
    WHERE id = $1
  `;

  const { rows } = await pool.query(query, [matchId]);
  return rows[0] || null;
}

module.exports = {
  createMatch,
  findAllMatches,
  findMatchById,
};