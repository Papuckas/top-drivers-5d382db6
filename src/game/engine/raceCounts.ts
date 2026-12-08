import type { CampaignStage, ChallengeSpec } from '../types/game';
import type { RaceSeries } from '../data/raceSeries';

export function countRaceContent(stages: CampaignStage[], challenges: ChallengeSpec[], series: RaceSeries[], campaignIds: string[], challengeIds: string[]) {
  const campaign = new Set(stages.map(stage => stage.id));
  const thematic = new Set([...challenges.map(challenge => challenge.id), ...series.flatMap(section => section.races.map(race => race.id))]);
  return {
    campaignTotal: campaign.size,
    regionTotal: new Set(stages.map(stage => stage.region)).size,
    campaignCompleted: [...campaign].filter(id => campaignIds.includes(id)).length,
    thematicTotal: thematic.size,
    themeTotal: challenges.length + series.filter(section => section.races.length > 0).length,
    thematicCompleted: [...thematic].filter(id => challengeIds.includes(id)).length,
  };
}