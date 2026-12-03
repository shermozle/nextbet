#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const DATASET='nextbet-20261203-v1';
const OUT='data';
const END=Date.parse('2026-12-03T00:00:00+11:00');
const DAY=86400000;
const dayStart=d=>Date.UTC(2026,8,4+d)-(d<=30?10:11)*3600000; // Sydney DST begins 4 October; midnight is still AEST that day.
const START=dayStart(0);
const USERS=6000;
const SEED=20261203;
let seed=SEED;
const random=()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
const pick=a=>a[Math.floor(random()*a.length)];
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const catalogue=JSON.parse(readFileSync('src/nextbet/markets.json','utf8')).filter(m=>m.status==='open');
const events=[];const summaries=[];const marketMap=new Map();
const funnel={visitors:USERS,registrationStarted:0,registered:0,verified:0,depositStarted:0,firstDeposit:0,bettors:0};
function marketFor(day, index){const key=`${day}-${index}`;if(marketMap.has(key))return marketMap.get(key);const template=catalogue[index];const starts=dayStart(day)+20*3600000;const m={...template,id:`nb-${day}-${template.id}`,startsAt:starts,resultedAt:starts+2*3600000,selections:template.selections.map((s,i)=>({...s,id:`nb-${day}-${template.id}-${i+1}`}))};marketMap.set(key,m);return m;}
for(let u=0;u<USERS;u++){
  const userId=`NB-HIST-${String(u+1).padStart(6,'0')}`;const deviceId=`NB-DEVICE-${String(u+1).padStart(6,'0')}`;
  // A modest growth trend and weekend peaks; weighted rejection preserves all 90 days.
  let day;do{day=Math.floor(random()*90);}while(random()>(0.65+day/260)*(new Date(dayStart(day)).getUTCDay()%6===0?1:.82));
  const mobile=random()<.72;const os=mobile?(random()<.62?'iOS':'Android'):(random()<.5?'Mac OS X':'Windows');
  const source=pick(['Organic Search','Organic Search','Direct','Paid Social','Paid Social','Paid Search','Affiliate']);
  const consent=random()>.10;const selfExcluded=random()<.012;const riskSuppressed=!selfExcluded&&random()<.016;
  const props={dataset:DATASET,synthetic:true,environment:'nextbet_demo',currency:'AUD',surface:'web',device_type:mobile?'Mobile':'Desktop',os_name:os,acquisition_source:source,appsflyer_source:source,appsflyer_campaign:source==='Paid Social'?'spring-sport-prospecting':source==='Paid Search'?'brand-and-racing':'organic',data_origin:'historical_backfill'};
  const userProps={...props,marketing_consent:consent,self_excluded:selfExcluded,risk_suppressed:riskSuppressed,suppressed:!consent||selfExcluded||riskSuppressed,verification_status:'not_started',has_deposited:false};
  let t=dayStart(day)+(8+random()*8)*3600000;let session=Math.floor(t);let seq=0;let identified=false;let balance=0;let firstDeposit=false;let betting=false;let totalStakes=0;let totalPayouts=0;let totalDeposits=0;let registered=false;let verified=false;
  function emit(name,ep={},advance=3000+random()*20000){t+=advance;if(t>=END)return false;events.push({event_type:name,...(identified?{user_id:userId}:{}),device_id:deviceId,time:Math.floor(t),session_id:session,insert_id:`${DATASET}-${u}-${seq++}`,platform:'Web',os_name:os,device_type:mobile?'Phone':'Desktop',country:'Australia',region:pick(['New South Wales','Victoria','Queensland']),language:'English',app_version:day>=76?'1.1-onboarding-fix':'1.0',event_properties:{...props,...ep},user_properties:{...userProps}});return true;}
  const finish=(outcome)=>summaries.push({userId,deviceId,outcome,source,device:props.device_type,os,registered,verified,firstDeposit,betting,suppressed:userProps.suppressed,totalDeposits,totalStakes,totalPayouts,balance});
  emit('Page Viewed',{page_name:'home'},0);
  if(random()<.33){emit('Market Viewed',{market_id:marketFor(day,1).id,sport:'Basketball',league:'NBL',market_status:'open'});}
  if(random()<(source==='Paid Social'?.28:.12)){finish('anonymous_browser');continue;}
  funnel.registrationStarted++;emit('Registration Started');
  if(random()<(mobile?.19:.10)){emit('Registration Validation Failed',{failure_reason:pick(['password_requirements','email_format','missing_field'])});if(random()<.58){finish('signup_abandoned');continue;}}
  if(random()<.08){finish('signup_abandoned');continue;}
  registered=true;identified=true;funnel.registered++;userProps.verification_status='pending';
  const promo=random()<.57?'WELCOME':'';userProps.promo_code=promo;
  emit('Registration Completed',{promo_code:promo,marketing_consent:consent,event_source:'simulated_server'});
  if(promo)emit('Promotion Code Applied',{promo_code:promo,benefit:'unspecified'});
  emit('Verification Started');
  // Synthetic demo signal: mobile iOS address matching improves for the last 14 days.
  const failRate=os==='iOS'?(day<76?.38:.16):.12;
  if(random()<failRate){emit('Verification Failed',{failure_reason:'address_mismatch',attempt:1,event_source:'simulated_server'});if(random()<.68){finish('verification_stalled');continue;}t+=3600000*(1+random()*35);session=Math.floor(t);emit('Page Viewed',{page_name:'verify'});emit('Verification Started');}
  if(t>=END-DAY){finish('verification_stalled');continue;}
  verified=true;funnel.verified++;userProps.verification_status='verified';
  emit('Verification Completed',{event_source:'simulated_server',attempt:1});emit('Deposit Limit Set',{deposit_limit:200});emit('Onboarding Completed',{deposit_limit:200});
  if(selfExcluded||riskSuppressed){emit('Account Suppressed',{reason:selfExcluded?'self_excluded':'risk_review'});finish('suppressed');continue;}
  if(random()<(source==='Paid Social'?.28:.13)){finish('verified_no_deposit');continue;}
  funnel.depositStarted++;emit('Deposit Started',{verification_status:'verified'});
  const method=random()<.65?'Debit card':'PayID';const amount=pick([25,50,50,100,100,150]);
  emit('Deposit Submitted',{amount,payment_method:method});
  if(random()<(mobile&&method==='Debit card'?.25:.08)){emit('Deposit Failed',{amount,payment_method:method,failure_reason:'provider_decline',event_source:'simulated_server'});if(random()<.55){finish('payment_abandoned');continue;}t+=60000*(2+random()*180);emit('Deposit Started',{verification_status:'verified'});emit('Deposit Submitted',{amount,payment_method:'PayID'});}
  if(t>=END-DAY){finish('payment_abandoned');continue;}
  let transaction=0;
  function deposit(value,paymentMethod){const transactionId=`${userId}-deposit-${transaction++}`;balance=round(balance+value);totalDeposits+=value;emit('Deposit Completed',{amount:value,payment_method:paymentMethod,transaction_id:transactionId,is_first_deposit:!firstDeposit,event_source:'simulated_server'});if(!firstDeposit){firstDeposit=true;funnel.firstDeposit++;userProps.has_deposited=true;emit('First Deposit',{amount:value,payment_method:paymentMethod,transaction_id:transactionId,event_source:'simulated_server'},1);}}
  deposit(amount,method);
  let sessionDay=day;while(sessionDay<89&&t>=dayStart(sessionDay+1))sessionDay++;if(t>dayStart(sessionDay)+19*3600000){sessionDay++;t=dayStart(sessionDay)+10*3600000;session=Math.floor(t);}let betSeq=0;
  const nSessions=1+Math.floor(random()*14);
  for(let visit=0;visit<nSessions;visit++){
    if(visit>0){sessionDay+=1+Math.floor(random()*10);if(sessionDay>=89)break;t=dayStart(sessionDay)+(9+random()*8)*3600000;session=Math.floor(t);emit('Page Viewed',{page_name:'home'});emit('User Logged In');}
    if(sessionDay>=89)break;
    const m=marketFor(sessionDay,Math.floor(random()*catalogue.length));
    if(t>m.startsAt-600000)throw Error('Journey would place after market close');
    emit('Sport Selected',{sport:m.sport});emit('Market Viewed',{market_id:m.id,sport:m.sport,league:m.league,market_status:'open'});
    const selection=pick(m.selections);emit('Bet Added',{market_id:m.id,selection_id:selection.id,sport:m.sport,odds:selection.odds});emit('Bet Slip Opened',{market_id:m.id,selection_count:1});
    if(random()<.24){if(random()<.45)emit('Bet Removed',{market_id:m.id,selection_id:selection.id});continue;}
    const stake=pick([5,10,10,15,20,25]);emit('Bet Stake Updated',{stake});
    if(balance<stake){emit('Bet Placement Failed',{failure_reason:'insufficient_funds',total_stake:stake});emit('Deposit Started',{verification_status:'verified'});emit('Deposit Submitted',{amount:50,payment_method:method});deposit(50,method);}
    const betId=`${userId}-bet-${betSeq++}`;const multi=random()<.22;const second=multi?marketFor(sessionDay,(catalogue.findIndex(x=>m.id.endsWith(x.id))+1)%catalogue.length):null;const secondSelection=second?pick(second.selections):null;
    if(second){emit('Market Viewed',{market_id:second.id,sport:second.sport,league:second.league,market_status:'open'});emit('Bet Added',{market_id:second.id,selection_id:secondSelection.id,sport:second.sport,odds:secondSelection.odds});}
    const odds=round(selection.odds*(secondSelection?.odds||1));
    balance=round(balance-stake);totalStakes+=stake;
    if(!betting){betting=true;funnel.bettors++;}
    emit('Bet Placed',{bet_id:betId,total_stake:stake,bet_type:multi?'multi':'single',leg_count:multi?2:1,combined_odds:odds,market_ids:[m.id,...(second?[second.id]:[])],sport:m.sport,event_source:'simulated_server'});
    const won=selection.outcome==='won'&&(!secondSelection||secondSelection.outcome==='won');
    const payout=won?round(stake*odds):0;
    t=m.resultedAt;session=-1;
    balance=round(balance+payout);totalPayouts+=payout;
    emit('Bet Settled',{bet_id:betId,result:won?'won':'lost',stake,payout,net_revenue:round(stake-payout),market_ids:[m.id,...(second?[second.id]:[])],event_source:'simulated_server'},0);
    if(random()<.4){session=Math.floor(t+60000);emit('Page Viewed',{page_name:'results'},60000);}
  }
  finish(betting?'active_bettor':'deposited_no_bet');
}
events.sort((a,b)=>a.time-b.time||a.insert_id.localeCompare(b.insert_id));
const ids=new Set();const users=new Map();
for(const e of events){if(ids.has(e.insert_id))throw Error('Duplicate insert_id');ids.add(e.insert_id);if(e.time<START||e.time>=END||e.time>Date.now())throw Error('Invalid timestamp');if(e.user_id){let u=users.get(e.user_id);if(!u){u={registered:false,verified:false,deposited:false,bets:new Set(),settled:new Set()};users.set(e.user_id,u);}if(e.event_type==='Registration Completed')u.registered=true;if(!u.registered)throw Error('Identified action before signup');if(e.event_type==='Verification Completed')u.verified=true;if(e.event_type==='First Deposit'){if(u.deposited)throw Error('Duplicate first deposit');if(!u.verified)throw Error('Deposit before verification');u.deposited=true;}if(e.event_type==='Bet Placed'){if(!u.deposited||!u.verified)throw Error('Bet before activation');u.bets.add(e.event_properties.bet_id);}if(e.event_type==='Bet Settled'){if(!u.bets.has(e.event_properties.bet_id)||u.settled.has(e.event_properties.bet_id))throw Error('Invalid settlement');u.settled.add(e.event_properties.bet_id);}}}
for(const u of summaries){if(u.balance<0||Math.abs(round(u.totalDeposits-u.totalStakes+u.totalPayouts)-u.balance)>.01)throw Error('Wallet does not reconcile');}
const counts=Object.fromEntries([...new Set(events.map(e=>e.event_type))].map(n=>[n,events.filter(e=>e.event_type===n).length]));
const bySource=Object.fromEntries([...new Set(summaries.map(u=>u.source))].map(s=>{const a=summaries.filter(u=>u.source===s);return [s,{visitors:a.length,registered:a.filter(u=>u.registered).length,firstDeposit:a.filter(u=>u.firstDeposit).length}]}));
const payload=events.map(e=>JSON.stringify(e)).join('\n')+'\n';
const hash=createHash('sha256').update(payload).digest('hex');
mkdirSync(OUT,{recursive:true});
writeFileSync(`${OUT}/events.ndjson`,payload);
writeFileSync(`${OUT}/customers.json`,JSON.stringify(summaries,null,2));
writeFileSync(`${OUT}/historical-markets.json`,JSON.stringify([...marketMap.values()],null,2));
const report={dataset:DATASET,seed:SEED,start:new Date(START).toISOString(),endExclusive:new Date(END).toISOString(),generatedAt:new Date().toISOString(),sha256:hash,totalEvents:events.length,visitors:USERS,identifiedUsers:users.size,funnel,bySource,eventCounts:counts,checks:['unique insert IDs','90-day bounds and no future timestamps','signup before identified actions','verification before first deposit','one first deposit per user','funding before bets','placement before one settlement per bet','nonnegative and reconciled wallets']};
writeFileSync(`${OUT}/backfill-report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--send')){
  const key=process.env.AMPLITUDE_API_KEY;if(!key)throw Error('Set AMPLITUDE_API_KEY to the target project ingestion key.');
  const checkpointFile=`${OUT}/ingestion-checkpoint.json`;let checkpoint={dataset:DATASET,sha256:hash,accepted:0,batches:[]};if(existsSync(checkpointFile)){checkpoint=JSON.parse(readFileSync(checkpointFile));if(checkpoint.sha256!==hash)throw Error('Dataset differs from prior ingestion manifest; refusing duplicate upload.');}
  for(let offset=checkpoint.accepted;offset<events.length;offset+=500){const batch=events.slice(offset,offset+500);let ok=false;for(let attempt=0;attempt<6;attempt++){
    let response;try{response=await fetch('https://api2.amplitude.com/batch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({api_key:key,events:batch}),signal:AbortSignal.timeout(30000)});}catch(err){if(attempt===5)throw err;await new Promise(r=>setTimeout(r,2000*2**attempt));continue;}
    const body=await response.json();if(response.ok&&body.code===200){if(body.events_ingested!==batch.length)throw Error(`Partial acceptance: ${JSON.stringify(body)}`);checkpoint.accepted=offset+batch.length;checkpoint.batches.push({offset,count:batch.length,at:new Date().toISOString(),code:body.code});writeFileSync(checkpointFile,JSON.stringify(checkpoint,null,2));ok=true;break;}if(response.status===429||response.status>=500){await new Promise(r=>setTimeout(r,2000*2**attempt));continue;}throw Error(`Ingestion failed ${response.status}: ${JSON.stringify(body)}`);
  }if(!ok)throw Error('Retries exhausted');if(offset%5000===0||checkpoint.accepted===events.length)console.log(`Accepted ${checkpoint.accepted}/${events.length}`);await new Promise(r=>setTimeout(r,150));}
  console.log(`COMPLETE: ${checkpoint.accepted} events accepted by Amplitude.`);
}
