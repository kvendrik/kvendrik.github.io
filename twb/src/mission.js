// The rules of the part you play: who says what, what you have to do, what goes wrong and where you start again. All texts come from story.json.
// No three.js and no page in here, so scripted players can run through the whole mission in node (tools/mission-test.mjs).
//
//   const G=mission(W,{touch});  G.start('sign');  every picture: G.update(dt,{seen:[names near the middle of the scope]});  when a bullet lands: G.shot({what,man,edge})
//   what: 'sign' 'man' 'car' 'snow'.  man: {name,roof,garrow}.  edge: the man on the roof stands where the others can see him fall.
//   G.state = {beat,who,text,task,mark,lit,tag,ticks,find,count,fail,done,look,left}: everything the picture has to show. mark = the wind mark that would hit now, lit = the same, but only while a shot is right: that one lights up red.
//   find = the men he has to look for now: while none of them is in the scope, an arrow at its edge points to the nearest (view/play.html, showTags)
// W is the world (src/play.js, or the pretend one of the test):
//   wind(level,seconds)  2 = flag straight out, 1 = half down       level()  what the wind is now
//   look(name,seconds,hold)   the view goes there by itself (hold: and stays there until the next look)              men(kind,t)  puts the men in place for a part: 'search' 'wait'
//   garrow(t) -> {stops,lighter,flame,wave}  the door opens at t    flee(t) -> second at which he is gone     alarm(t) -> {car:[names],reach:[seconds]}
//   roofSafe(t) -> does he stand far enough back that nobody sees him fall
//   roofBack(t) -> how often the man on the roof has gone back to the middle and returned to the edge since the part began
//   families(t)  the doors of the cable car open and they come out     count(t)  the recording of the count begins at t
//   say(who,text) -> seconds it takes, or nothing (then it is counted from the words)     sound(name)
import {COUNT,FIRST,LONG} from './count.js';
export const MEN=8;
const ONES='One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' '),word=n=>ONES[n-1]||(n<30?'Twenty':'Thirty')+(n%10?'-'+ONES[n%10-1].toLowerCase():'');
const secs=s=>.8+s.split(/\s+/).length*.34;

export function mission(W,{touch=false}={}){
  const T={aim:touch?'Drag to aim, tap Fire':'Mouse: aim. Left click: fire',breath:touch?'Hold Breath to keep the scope still':'Hold Shift or the right mouse button: hold your breath',zoom:touch?'Two fingers: zoom in':'Mouse wheel: zoom in',reload:touch?'Tap Reload':'R: reload'};
  const st={beat:null,who:'',text:'',task:'',mark:0,lit:0,tag:null,ticks:null,find:null,fail:null,done:false,look:null,left:null,count:0,locked:false};
  let t=0,b=null,t0=0,script=[],until=0,restart=null,B={};

  const BEATS={
    // 1:58 the rifle is tried on the old ski sign: straight at it misses, mark 2 hits, then half the wind and mark 1
    sign:{save:true,begin(){W.wind(2,0);W.look('sign',2.2);task(`Shoot the ski sign\n${T.aim}`)},
      say:[['RUTH','Before you look for him, try the rifle. There\'s an old ski sign, left of the station. The ice on those cables cracks all morning. They\'ll think your shot is the ice.']],
      shot(r){if(r.what==='sign')return'sign3';if(r.what==='snow')return'sign2'},bad:'That gave you away. Shoot the ski sign first.'},
    sign2:{begin(){W.wind(2,1);task('');B.on=false},ok:()=>B.on,
      say:[['YOU','Wind took it right.'],()=>{W.look('flag',1.2,true);task('The red flag shows the wind.')},1.2,['RUTH','What\'s the flag doing?'],['YOU','Straight out.'],()=>{B.on=true;W.look('sign',1.2);task('Flag straight out: strong wind.\nPut the red 2 on the sign, then fire.')},['RUTH','Then use mark two.']],
      shot(r){if(r.what==='sign')return'sign3'},bad:'That gave you away. Shoot the ski sign first.'},
    sign3:{begin(){task('');B.on=false},ok:()=>B.on,
      say:[1.6,()=>{W.look('flag',1.1,true);task('The red flag shows the wind.')},1.7,()=>W.wind(1,2.2),['YOU','Hit. Flag\'s dropping.'],.5,['RUTH','Half flag, mark one. Once more.'],()=>{B.on=true;W.look('sign',1.2);task(`Flag half down: less wind.\nPut the red 1 on the sign, then fire.\n${T.breath}`)}],
      shot(r){if(r.what==='sign')return'search'},bad:'That gave you away. Shoot the ski sign first.'},
    // 2:44 the search. Nobody limps
    search:{save:true,begin(){B.seen=new Set;st.ticks=B.seen;W.men('search',t);W.wind(2,6);W.look('terrace',2.4);count()},
      say:[['RUTH','Now see if he\'s outside. They all wear the same coat, so watch the legs. Don\'t shoot anyone.'],()=>W.look('nextcar',1.6,true),.9,['YOU','The next cable car is standing there. Frozen windows. One of them\'s taking soup to it.'],()=>W.look('terrace',1.4),['RUTH','It should be empty until Friday. Find the leg first.']],
      step(i){for(const n of i.seen||[])if(!B.seen.has(n)&&B.seen.size<MEN){B.seen.add(n);count()}st.find=t-t0>17?(i.all||[]).filter(n=>!B.seen.has(n)):null;if(quiet()&&(B.seen.size>=MEN||t-t0>31))return'door'},bad:'That was not Garrow. Look at the legs.'},
    door:{begin(){task('');st.ticks=null;W.look('door',2)},say:[['YOU','That\'s all of them. One slipped, but he\'s not here.'],['RUTH','Then he\'s inside. He\'ll come out to smoke.'],1.5],then:'roof',bad:'That was not Garrow. Look at the legs.',back:'search'},
    // 3:19 the man on the roof, before the sun comes down to the ledge
    roof:{save:true,begin(){W.wind(2,1);W.men('roof',t);W.look('roof',1.8);W.sun?.(t,0);task('')},
      // first we see him through the scope, then he looks up at the sun, then back to the guard; the flag is shown when he reads it
      say:[2.1,['YOU','Guard on the roof, with field glasses.'],.5,()=>W.look('sun',3),['YOU','And the sun\'s coming down on me.'],1,()=>W.look('roof',1.2),['RUTH','Then he\'ll see you. Shoot him when he steps back from the edge. The men below won\'t see him fall.'],()=>W.look('flag',1,true),1,['YOU','Flag\'s out. Mark two.'],()=>{W.look('roof',1);B.on=true;st.find=['roof'];task('Wait until the roof guard walks back and warms his hands.\nThen put the red 2 on him and shoot.')}],
      ok:()=>B.on&&(!W.roofSafe||W.roofSafe(t)),
      step(){const n=W.roofBack(t);if(n>=3)return fail('The guard saw you. Shoot him before the sun reaches you.');if(n>=2&&B.on&&!B.last){B.last=true;task('Last chance: the sun is almost on you.\nShoot the roof guard when he walks back.')}},
      shot(r){if(r.what==='man'&&r.man.roof)return r.edge?fail('They saw him fall. Wait until he walks back from the edge.'):'wait'},bad:'That gave you away. Wait until the roof guard walks back, then shoot him.'},
    // 4:22 waiting. She tells the rest
    wait:{save:true,begin(){task('Wait for Garrow. Don\'t shoot yet.');W.men('wait',t);W.sun?.(t+6,16)},
      say:[1.2,['YOU','Roof\'s clear.'],['RUTH','Good. Now we wait for Garrow.'],()=>W.look('door',2.5),3,['YOU','You never told me why he changed.'],['RUTH','With that leg he couldn\'t walk the mountains any more. So I sent him away.'],3,
        ['RUTH','Then another man offered him money. A man who gets rich from this war.'],3,()=>W.look('nextcar',3),['RUTH','When families die, the town blames the enemy, and the war goes on.'],2,['RUTH','That\'s what Garrow gets paid for.'],2],then:'window',bad:'That gave you away. Wait for Garrow.'},
    window:{begin(){task('');W.look('window',1.6);W.sound?.('wipe');W.window?.(t+1.2)},say:[4,['YOU','Ruth. There are people in the cable car.'],3,['RUTH','Then he isn\'t waiting for Friday. He\'s doing it today. When he waves, that car leaves. Shoot him before he waves.'],()=>task('Watch the main door.\nShoot Garrow before he waves.'),1],then:'out',bad:'That gave you away. Wait for Garrow.',back:'wait'},
    // 5:31 three men come out. The third one limps
    out:{save:true,begin(){task('Watch the main door.\nShoot Garrow before he waves.');W.men('wait',t);W.wind(2,1);W.look('door',2);B.G=W.garrow(t+3.5);B.said={}},
      say:[10.6,['YOU','Left leg.'],()=>{st.tag={name:'garrow',text:'Garrow',until:t+5};st.find=['garrow']},['RUTH','That\'s him.'],()=>task('Follow Garrow, the man with the stiff left leg.\nShoot when he stands still at the flag.'),['RUTH','Not while he\'s walking. He\'ll stop at the flag to smoke. Then he\'ll stand still.']],
      step(){const G=B.G,once=(k,at,f)=>{if(t>=at&&!B.said[k]){B.said[k]=1;f()}};
        once('light',G.lighter+1.2,()=>{task('Garrow stands still. Wait until the flag drops, then shoot.');add(['YOU','Lighter won\'t catch.'],['RUTH','Go on, Martin.'])});
        once('calm',G.flame-2.6,()=>{W.wind(1,2.4);W.sound?.('heart')});
        once('flame',G.flame,()=>{task('Now! Put the red 1 on Garrow and fire.');add(['YOU','Half flag. Mark one.'])});
        once('dont',G.wave-9,()=>{task('Shoot Garrow before he waves.\nPut the red 1 on him.');add(['RUTH','Don\'t let him wave.'])});
        if(B.gone){if(t>=B.gone)return fail('Garrow got away. Shoot him when he stands still at the flag.')}else if(t>=G.wave+3)return fail('Garrow waved and the cable car left with the families. Shoot him before he waves.')},
      ok:()=>B.gone||t>=B.G.flame-.3,
      shot(r){if(r.what==='man')return r.man.garrow?'down':fail('That was not Garrow. Shoot the man whose left leg doesn\'t bend.');if(r.what==='snow'&&r.near&&!B.gone){B.gone=W.flee(t);script=[];until=t;add(['YOU','Missed. He\'s running.'],['RUTH','Stop him before he gets away.']);task('Garrow is getting away. Shoot him.\nPut the red mark on him.')}},
      bad:'That was not Garrow. Shoot the man whose left leg doesn\'t bend.'},
    down:{begin(){task('');W.sound?.('quiet')},say:[2.2,['YOU','Down.'],3.4,['RUTH','Right.'],.6],then:'alarm',free:true},
    // 6:24 five go to the truck, five to the cable car
    alarm:{save:true,begin(){B.A=W.alarm(t);B.left=new Set(B.A.car);B.wind=t+9;B.level=2;W.wind(2,1);W.look('truck',1.3,true);B.turned=false;left()},ok:()=>true,
      say:[1.6,['YOU','Five to the truck. Five to the cable car.'],['RUTH','Let the truck go. The others want to hide behind those families. Stop them.']],
      step(){if(!B.turned&&t-t0>3.3){B.turned=true;W.look('runners',1.3)}st.find=t-t0>5?[...B.left]:null; // first the five at the truck, and with "Five to the cable car" over to the others
        if(t>B.wind){B.level=3-B.level;W.wind(B.level,2.5);B.wind=t+14}
        for(let i=0;i<B.A.car.length;i++)if(B.left.has(B.A.car[i])&&t>=B.A.reach[i])return fail('One of his men reached the families. Shoot them before they get to the cable car.')},
      shot(r){if(r.what==='man'&&B.left.delete(r.man.name)){left();if(!B.left.size)return'over'}},bad:null},
    over:{begin(){task('');st.locked=true;W.wind(1,6)},say:[1.4,()=>W.look('nextcar',2.2),2.4,['YOU','Nobody left near the cable car.'],3],then:'families',free:true},
    // 7:44 the doors open and they come out
    // he counts every one of them aloud: one number, one person through the door (times: count.js, people: families.js)
    families:{begin(){W.look('nextcar',2.4);W.families?.(t);W.count?.(t+FIRST);st.count=0},say:[2.6,['YOU','The doors are opening.'],['RUTH','Count them for me.'],()=>{until=t0+FIRST+LONG},()=>{st.count=0},.6,['RUTH','How many?'],['YOU','Thirty-one. All alive.'],4,['RUTH','Last time you said one.'],5],
      step(){const s=t-t0-FIRST;if(s<0||s>=LONG)return;let n=0;while(n<COUNT.length&&s>=COUNT[n])n++;if(n!==st.count){st.count=n;st.who='YOU';st.text=word(n)+'.'}},then:'end',free:true},
    end:{begin(){st.done=true;st.task='';st.title='THEY WAVED BACK'}},
  };

  const task=s=>{st.task=s},count=()=>task(`Is one of them limping? Look at all ${MEN} men.\n${B.seen.size} of ${MEN} seen. Don't shoot.\n${T.zoom}`);
  const left=()=>task(`Stop the men running left to the cable car: ${B.left.size} to go\nLet the truck go.`);
  const quiet=()=>!script.length&&t>=until,add=(...x)=>script.push(...x);
  function go(id){b=BEATS[id];if(!b)throw Error('no part '+id);st.beat=id;t0=t;script=(b.say||[]).slice();until=t;st.who=st.text='';st.tag=st.find=null;st.lit=st.count=0;if(b.save){restart=id;B={}}b.begin?.()}
  // the siren: what went wrong, in one sentence, and back to the last place that was kept
  function fail(text,to){if(st.fail)return;W.sound?.('siren');script=[];st.who=st.text='';st.lit=0;st.tag=st.ticks=st.find=null;st.fail={text,to:to||b.back||restart,at:t};return null}
  function talk(){while(t>=until){st.who=st.text='';const x=script.shift();if(x===undefined)return;if(typeof x==='number')until=t+x;else if(typeof x==='function')x();else{[st.who,st.text]=x;until=t+(W.say?.(...x)||secs(x[1]))+.25}}}

  return{state:st,BEATS,get t(){return t},start(id='sign',at=t){t=at;st.fail=null;st.done=st.locked=false;go(id)},
    again(){if(!st.fail)return;const to=st.fail.to;st.fail=null;st.locked=false;W.clear?.(t,to);go(to)},
    update(dt,input={}){t+=dt;if(st.done||!b)return;if(st.fail){return}talk();
      const v=W.level();st.mark=Math.abs(v-Math.round(v))<.2?Math.round(v):0; // while the wind changes, no mark is lit: wait for it
      st.lit=st.mark&&b.ok?.()?st.mark:0;if(st.tag&&t>st.tag.until)st.tag=null;
      const n=b.step?.(input);if(st.fail)return;if(n)return go(n);if(b.then&&quiet())go(b.then)},
    // a bullet has landed
    shot(r){if(st.fail||st.done||!b)return;const n0=st.beat;
      if(r.what==='car')return void fail('You hit the cable car.');
      const n=b.shot?.(r);if(st.fail)return;if(n)return go(n);
      if(r.what==='man'&&b.bad&&!b.free&&st.beat===n0)fail(b.bad)}};
}
