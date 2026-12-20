'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const script=fs.readFileSync(path.join(__dirname,'..','assets','concept3-hub.js'),'utf8');

async function render(primary_forecast){
 const lab={},select={};
 const game={game_id:'401910149',tip_utc:'2026-12-20T20:00:00Z',
  away:{abbr:'WAS',name:'Washington Wizards'},home:{abbr:'BKN',name:'Brooklyn Nets'},
  primary_forecast,research_score_machine:{available:true,home_win_probability:.5943080938046538}};
 const ledger={entries:[{melbourne_date:'2026-12-21',lock_path:'lock.json'}]};
 const lock={locked_at_utc:'2026-12-20T17:53:27.664Z',forecasts:[game]};
 const document={readyState:'complete',getElementById:id=>id==='c3-lab'?lab:id==='c3-game-select'?select:null,querySelectorAll:()=>[]};
 const fetch=async url=>{const data=url==='../data/audit-ledger.json'?ledger:url==='../lock.json'?lock:null;return {ok:!!data,json:async()=>data}};
 vm.runInNewContext(script,{window:{},document,location:{search:''},URLSearchParams,fetch});
 await new Promise(resolve=>setImmediate(resolve));
 return lab.innerHTML;
}

test('Predictor shows locked production Elo separately from One Machine research',async()=>{
 const html=await render({model_id:'production_elo_v7',home_win_probability:.6324346005030995});
 assert.match(html,/Locked production Elo<\/strong> · WAS 37% · BKN 63%/);
 assert.match(html,/Research Win Probability[\s\S]*ONE MACHINE · JOINT RESEARCH V1[\s\S]*<strong>59%<\/strong>/);
 assert.doesNotMatch(html,/Headline M5/);
});

test('Predictor does not substitute research for missing locked production Elo',async()=>{
 const html=await render(undefined);
 assert.match(html,/Locked production Elo<\/strong> · unavailable in this lock/);
 assert.match(html,/<strong>59%<\/strong>/);
});
