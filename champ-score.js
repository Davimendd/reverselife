// Os pontos da etapa são independentes dos pontos já guardados para o ranking.
export function advanceStageScores(players){
  Object.values(players).forEach((p) => {
    p.savedPts = (p.savedPts || 0) + (p.pts || 0);
    p.pts = 0;
    p.down = 0;
    p.hp = 3;
  });
}

export const competitionPoints = (player) => (player.savedPts || 0) + (player.pts || 0);

// Uma redução usa primeiro os pontos da etapa e depois os já guardados.
export function adjustCompetitionScore(player, delta){
  if (!Number.isSafeInteger(delta) || !delta) return false;
  const total = competitionPoints(player);
  if (!Number.isSafeInteger(total + delta)) return false;
  if (delta > 0) player.pts = (player.pts || 0) + delta;
  else {
    const fromStage = Math.min(player.pts || 0, -delta);
    player.pts = (player.pts || 0) - fromStage;
    player.savedPts = Math.max(0, (player.savedPts || 0) - (-delta - fromStage));
  }
  return true;
}
