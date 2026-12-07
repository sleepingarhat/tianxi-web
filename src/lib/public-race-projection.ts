import type { PublicRace } from './race-seo';
import type { RaceHorse } from './tx-api';
const raceKeys=['id','raceNumber','title','class','className','distance','distanceM','going','track','course','prize','startTime','videoUrl','cardStatus','isDeclaredCard','drawStatus','meetingDate','date','venue'] as const;
const horseKeys=['id','horseNumber','name','nameCh','code','draw','jockey','jockeyCh','trainer','trainerCh','finishingPosition','finishTime','winOdds','runningPosition','lbw','gear','weight','bodyWeight','declaredWeight','actualWeight','rating','ratingChange','bodyWeightChange','bestTime','daysSinceRun','possibleOverweight','ageAllowance','age','silksCode'] as const;
function pick(input:object, keys:readonly string[]) {
  const row=input as Record<string,unknown>;
  return Object.fromEntries(keys.filter(key=>key in row).map(key=>[key,row[key]]));
}
export function publicRaceProjection(race:PublicRace):PublicRace {
  const row=pick(race,raceKeys) as PublicRace;
  const horses=(rows:RaceHorse[])=>rows.map(h=>pick(h,horseKeys) as RaceHorse);
  if(Array.isArray(race.horses))row.horses=horses(race.horses);
  if(Array.isArray(race.entries))row.entries=horses(race.entries);
  return row;
}