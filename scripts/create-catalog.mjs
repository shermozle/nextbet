import {writeFileSync} from 'node:fs';
const rows=[
['nba-bos-ny','Basketball','NBA','Boston Celtics v New York Knicks','Tomorrow · 11:30 AEDT','2026-12-04T11:30:00+11:00','112 – 104',['Boston Celtics',1.72,'won'],['New York Knicks',2.15,'lost']],
['nbl-syd-per','Basketball','NBL','Sydney Kings v Perth Wildcats','Tonight · 19:30 AEDT','2026-12-03T19:30:00+11:00','94 – 88',['Sydney Kings',1.85,'won'],['Perth Wildcats',1.95,'lost']],
['al-syd-mel','Football','A-League','Sydney FC v Melbourne Victory','Tomorrow · 19:45 AEDT','2026-12-04T19:45:00+11:00','2 – 1',['Sydney FC',2.15,'won'],['Draw',3.4,'lost'],['Melbourne Victory',3.1,'lost']],
['cricket-aus-nz','Cricket','International T20','Australia v New Zealand','Saturday · 18:10 AEDT','2026-12-05T18:10:00+11:00','Australia won by 6 wickets',['Australia',1.55,'won'],['New Zealand',2.5,'lost']],
['epl-ars-che','Football','Premier League','Arsenal v Chelsea','Sunday · 03:30 AEDT','2026-12-06T03:30:00+11:00','1 – 1',['Arsenal',1.9,'lost'],['Draw',3.6,'won'],['Chelsea',3.8,'lost']],
['nfl-buf-kc','American Football','NFL','Buffalo Bills v Kansas City Chiefs','Monday · 08:25 AEDT','2026-12-07T08:25:00+11:00','27 – 24',['Buffalo Bills',1.8,'won'],['Kansas City Chiefs',2.05,'lost']],
['race-randwick','Racing','Thoroughbreds','Randwick · Race 4','Benchmark 72 · 1,400m · Good 4','2026-12-03T14:20:00+11:00','1st: Harbour Light · 2nd: Last Horizon · 3rd: Silver Signal',['Harbour Light',3.4,'won'],['Last Horizon',4.6,'lost'],['Silver Signal',5.5,'lost'],['Northbound',8,'lost']],
['race-flemington','Racing','Thoroughbreds','Flemington · Race 6','Summer Sprint · 1,200m · Good 3','2026-12-03T15:40:00+11:00','1st: Lime Lightning · 2nd: First Edition · 3rd: Bold Intent',['First Edition',2.8,'lost'],['Lime Lightning',4.2,'won'],['Bold Intent',6,'lost'],['City Circuit',9.5,'lost']],
['race-eagle','Racing','Thoroughbreds','Eagle Farm · Race 3','Class 2 · 1,600m · Soft 5','2026-12-03T14:55:00+11:00','1st: Pacific Drive · 2nd: Golden Hour',['Pacific Drive',2.9,'won'],['Golden Hour',3.8,'lost'],['Blue Current',5.5,'lost'],['Southern Star',11,'lost']],
['grey-wenty','Racing','Greyhounds','Wentworth Park · Race 5','Grade 5 · 520m','2026-12-03T20:15:00+11:00','1st: Quick Signal · 2nd: Flash Point',['Quick Signal',2.6,'won'],['Flash Point',3.4,'lost'],['Night Shift',5.5,'lost']],
['harness-menangle','Racing','Harness','Menangle · Race 2','Pace · 1,609m','2026-12-03T18:05:00+11:00','1st: Smooth Operator · 2nd: One More Lap',['Smooth Operator',2.3,'won'],['One More Lap',3.6,'lost'],['Home Straight',5.2,'lost']],
['past-nba','Basketball','NBA','Los Angeles Lakers v Denver Nuggets','Yesterday · Full time','2026-12-02T13:00:00+11:00','108 – 116',['Los Angeles Lakers',2.1,'lost'],['Denver Nuggets',1.75,'won']],
['past-race','Racing','Thoroughbreds','Sandown · Race 7','Yesterday · Final result','2026-12-02T16:40:00+11:00','1st: Open Horizon · 2nd: Daybreak · 3rd: Blue Moon',['Open Horizon',3.8,'won'],['Daybreak',4.2,'lost'],['Blue Moon',6,'lost']],
['past-void','Cricket','Domestic T20','Brisbane v Adelaide','Yesterday · Abandoned','2026-12-02T18:10:00+11:00','Match abandoned · All stakes refunded',['Brisbane',1.9,'void'],['Adelaide',1.9,'void']]
];
const markets=rows.map(([id,sport,league,title,subtitle,startsAt,result,...runners],i)=>({id,sport,league,title,subtitle,startsAt,result,status:id.startsWith('past-')?'resulted':'open',featured:i<4,selections:runners.map(([name,odds,outcome],n)=>({id:`${id}-${n+1}`,name,odds,outcome}))}));
writeFileSync('src/nextbet/markets.json',JSON.stringify(markets,null,2)+'\n');
