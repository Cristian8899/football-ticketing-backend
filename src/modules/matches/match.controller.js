const matchService = require('./match.service');

async function createMatch(req, res) {
  const match = await matchService.createMatch(req.body);
  res.status(201).json(match);
}

async function getAllMatches(req, res) {
  const matches = await matchService.getAllMatches();
  res.status(200).json(matches);
}

async function getMatchById(req, res) {
  const match = await matchService.getMatchById(req.params.matchId);
  res.status(200).json(match);
}

module.exports = {
  createMatch,
  getAllMatches,
  getMatchById,
};