#!/usr/bin/env node
// Additive, deterministic synthetic Currents-style events. No connection to Braze.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const DATASET='nextbet-braze-roundtrip-20261203-v1';
const DAY=86400000, START=Date.parse('2026-11-23T09:00:00+11:00');
const CUTOFF=Date.parse('2026-11-23T00:00:00+11:00');
const hash=s=>createHash('sha256').update(s).digest('hex');
const previous=readFileSync('data/events.ndjson','utf8').trim().split('\n').map(JSON.parse);
const last=new Map(); for(const e of previous)if(e.user_id)last.set(e.user_id,e);
// Same registration / no-deposit / consent-and-suppression eligibility as the presented cohort.
const candidates=[...last.values()].filter(e=>!e.user_properties.has_deposited&&!e.user_properties.suppressed&&e.time<CUTOFF&&e.time>=START-30*DAY)
 .sort((a,b)=>hash('enrol-'+a.user_id).localeCompare(hash('enrol-'+b.user_id))).slice(0,400);
assert.equal(candidates.length,400);
const arms=candidates.sort((a,b)=>hash('random-assignment-'+a.user_id).localeCompare(hash('random-assignment-'+b.user_id)));
const events=[],members=[];
const sources={'Braze Canvas Entered':'users.canvas.Entry','Braze Email Sent':'users.messages.email.Send','Braze Email Delivered':'users.messages.email.Delivery','Braze Email Opened':'users.messages.email.Open','Braze Email Clicked':'users.messages.email.Click','Braze Email Bounced':'users.messages.email.Bounce','Braze Email Unsubscribed':'users.messages.email.Unsubscribe','Braze Canvas Converted':'users.canvas.Conversion'};
for(let i=0;i<arms.length;i++){
 const old=arms[i],treatment=i<300,rank=treatment?i:i-300;
 const variant=treatment?'Onboarding assistance':'No-message holdout';
 const entered=START+(parseInt(hash(old.user_id).slice(0,6),16)%360)*60000;
 const clicked=treatment&&rank<120;
 const converts=treatment?(rank<72||(rank>=120&&rank<138)):rank<15;
 const bets=converts&&(treatment?rank<60:rank<10);
 const entryId=`${DATASET}-${old.user_id}`,dispatch=`${entryId}-email-1`;
 const props={...old.user_properties,braze_canvas_name:'Nextbet onboarding assistance',braze_canvas_variant:variant,braze_roundtrip_wave:'23 Nov 2026',braze_enrolled:true};
 const common={dataset:DATASET,synthetic:true,environment:'nextbet_demo',canvas_id:'demo-nextbet-onboarding-v1',canvas_name:'Nextbet onboarding assistance',canvas_variation_id:treatment?'demo-assistance':'demo-holdout',canvas_variant:variant,in_control_group:!treatment,canvas_entry_id:entryId,cohort_id:'amr811co',audience_rule:'Registered; no deposit; consented; not self-excluded or risk-suppressed',wave:'23 Nov 2026',measurement_window_days:7,acquisition_source:old.event_properties.acquisition_source,device_type:old.event_properties.device_type,currency:'AUD'};
 let seq=0,verified=props.verification_status==='verified';
 function emit(name,time,ep={}){const braze=!!sources[name];events.push({event_type:name,user_id:old.user_id,device_id:old.device_id,time,session_id:braze||name==='Braze Outcome Window Closed'?-1:Math.floor(entered),insert_id:`${entryId}-${seq++}`,platform:old.platform,os_name:old.os_name,country:'Australia',event_properties:{...common,data_origin:braze?'simulated_braze_currents':'braze_roundtrip_demo',event_source:braze?'simulated_braze_currents':'simulated_server',...(braze?{source_event:sources[name],external_user_id:old.user_id}:{}),...ep},user_properties:{...props}});}
 emit('Braze Canvas Entered',entered);
 if(treatment){
  const message={canvas_step_id:'demo-email-setup-help',canvas_step_name:'Help finish account setup',channel:'email',dispatch_id:dispatch};
  emit('Braze Email Sent',entered+60000,message);
  if(rank>=294)emit('Braze Email Bounced',entered+90000,{...message,bounce_reason:'synthetic_hard_bounce'});
  else{
   emit('Braze Email Delivered',entered+90000,message);
   if(rank<210)emit('Braze Email Opened',entered+(20+rank%90)*60000,{...message,machine_open:false});
   if(clicked)emit('Braze Email Clicked',entered+(120+rank%90)*60000,{...message,link_alias:'resume_onboarding',url:'https://shermozle.github.io/nextbet/#home'});
   if(rank>=250&&rank<254){props.marketing_consent=false;props.suppressed=true;emit('Braze Email Unsubscribed',entered+DAY,{...message});}
  }
 }
 if(converts){
  const returned=entered+(clicked?4:24)*3600000+(rank%5)*DAY;
  emit('Page Viewed',returned,{page_name:verified?'deposit':'verify',utm_source:clicked?'braze':'direct',utm_medium:clicked?'email':'none',utm_campaign:clicked?'onboarding-assistance':'none'});
  if(!verified){emit('Verification Started',returned+60000);props.verification_status='verified';emit('Verification Completed',returned+120000,{attempt:2});emit('Deposit Limit Set',returned+150000,{deposit_limit:200});emit('Onboarding Completed',returned+180000,{deposit_limit:200});verified=true;}
  const depositTime=returned+300000,amount=[25,50,50,100][rank%4],transaction_id=`${entryId}-deposit`;
  emit('Deposit Started',returned+240000,{verification_status:'verified'});
  emit('Deposit Submitted',returned+270000,{amount,payment_method:'PayID'});
  props.has_deposited=true;
  emit('Deposit Completed',depositTime,{amount,payment_method:'PayID',is_first_deposit:true,transaction_id});
  emit('First Deposit',depositTime+1,{amount,payment_method:'PayID',transaction_id});
  emit('Braze Canvas Converted',depositTime+2000,{conversion_event:'First Deposit',conversion_behavior_index:0});
  if(bets){
   const bet_id=`${entryId}-bet`,market_id=`${entryId}-fixture`,won=rank%3===0,payout=won?18.5:0;
   emit('Market Viewed',depositTime+300000,{market_id,sport:'Basketball',league:'NBL',market_status:'open'});
   emit('Bet Added',depositTime+330000,{market_id,selection_id:`${market_id}-1`,odds:1.85});
   emit('Bet Placed',depositTime+360000,{bet_id,total_stake:10,bet_type:'single',leg_count:1,combined_odds:1.85,market_ids:[market_id],sport:'Basketball'});
   emit('Bet Settled',depositTime+7200000,{bet_id,stake:10,result:won?'won':'lost',payout,net_revenue:10-payout,market_ids:[market_id]});
  }
 }
 emit('Braze Outcome Window Closed',entered+7*DAY,{converted_within_7d:converts,bet_within_7d:bets});
 members.push({user_id:old.user_id,variant,entered:new Date(entered).toISOString(),clicked,converted:converts,bet:bets});
}
events.sort((a,b)=>a.time-b.time||a.insert_id.localeCompare(b.insert_id));
const ids=new Set(previous.map(e=>e.insert_id));
for(const e of events){assert(!ids.has(e.insert_id));ids.add(e.insert_id);assert(e.time<Date.parse('2026-12-03T00:00:00+11:00'));assert(e.time>last.get(e.user_id).time);if(e.event_type.startsWith('Braze Email'))assert.equal(e.event_properties.in_control_group,false);}
for(const m of members){const es=events.filter(e=>e.user_id===m.user_id);assert.equal(es.filter(e=>e.event_type==='First Deposit').length,m.converted?1:0);assert.equal(es.filter(e=>e.event_type==='Bet Placed').length,es.filter(e=>e.event_type==='Bet Settled').length);const first=es.find(e=>e.event_type==='First Deposit');if(first){assert(first.time<es[0].time+7*DAY);assert.equal(first.user_properties.verification_status,'verified');}if(!m.variant.startsWith('Onboarding'))assert(!es.some(e=>e.event_type.startsWith('Braze Email')));}
const eventCounts=Object.fromEntries([...new Set(events.map(e=>e.event_type))].map(n=>[n,events.filter(e=>e.event_type===n).length]));
const payload=events.map(JSON.stringify).join('\n')+'\n',sha256=hash(payload);
const report={dataset:DATASET,synthetic:true,description:'Earlier wave of the same cohort eligibility; illustrative fixed outcomes, not measured Nextbet lift. Normalized display event names; source_event preserves Currents event family.',sha256,totalEvents:events.length,enrolled:400,treatment:{users:300,delivered:294,opened:210,clicked:120,firstDeposits:90,bettors:60},holdout:{users:100,firstDeposits:15,bettors:10},firstDepositRates:{treatment:.30,holdout:.15,absolutePercentagePoints:15,relativeLift:1,illustrativeIncrementalDepositors:45},exampleUser:members.find(m=>m.clicked&&m.bet).user_id,eventCounts,checks:['same audience eligibility at entry','existing customer IDs','no control messages','seven complete observation days','no future events','no prior deposits or overwritten historical events','one first deposit and matching settlements','unique stable insert IDs'],members};
writeFileSync('data/braze-roundtrip.ndjson',payload);writeFileSync('data/braze-roundtrip-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,members:undefined},null,2));
if(process.argv.includes('--send')){
 const key=process.env.AMPLITUDE_API_KEY;assert(key,'Set AMPLITUDE_API_KEY');const path='data/braze-roundtrip-checkpoint.json';let cp=existsSync(path)?JSON.parse(readFileSync(path)):{sha256,accepted:0};assert.equal(cp.sha256,sha256);
 for(let off=cp.accepted;off<events.length;off+=500){const batch=events.slice(off,off+500);let ok=false;for(let attempt=0;attempt<6;attempt++){const response=await fetch('https://api2.amplitude.com/batch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({api_key:key,events:batch}),signal:AbortSignal.timeout(30000)});const body=await response.json();if(response.ok&&body.code===200){assert.equal(body.events_ingested,batch.length);cp.accepted=off+batch.length;writeFileSync(path,JSON.stringify(cp,null,2));ok=true;console.log(`Accepted ${cp.accepted}/${events.length}`);break;}if(response.status!==429&&response.status<500)throw Error(JSON.stringify(body));await new Promise(r=>setTimeout(r,2000*2**attempt));}assert(ok,'Retries exhausted');}
}
