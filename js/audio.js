// 音：曲も効果音もその場で合成（オリジナル）
let ac,master,mus,busA,busB,sfx,crowdG,dist,noise,timer,step=0,next=0,mode=0,muted=false,playing=false;
const hz=m=>440*2**((m-69)/12);
export const Sound={
  init(){if(ac){ac.resume();return}ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.gain.value=muted?0:.8;const cp=ac.createDynamicsCompressor();master.connect(cp);cp.connect(ac.destination);
    mus=ac.createGain();mus.gain.value=.5;mus.connect(master);busA=ac.createGain();busB=ac.createGain();busB.gain.value=0;busA.connect(mus);busB.connect(mus);sfx=ac.createGain();sfx.gain.value=.9;sfx.connect(master);
    dist=[busA,busB].map(b=>{const w=ac.createWaveShaper(),c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;c[i]=Math.tanh(x*7)}w.curve=c;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=3200;const g=ac.createGain();g.gain.value=.15;w.connect(l);l.connect(g);g.connect(b);return w});
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const cs=ac.createBufferSource();cs.buffer=noise;cs.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=720;f.Q.value=.5;crowdG=ac.createGain();crowdG.gain.value=.03;cs.connect(f);f.connect(crowdG);crowdG.connect(master);cs.start();
    timer=setInterval(tick,40)},
  mute(v){muted=v;if(ac)master.gain.setTargetAtTime(v?0:.8,ac.currentTime,.03)},
  suspend(v){if(ac)v?ac.suspend():ac.resume()},
  play(m){mode=m;if(!ac)return;if(!playing){playing=true;step=0;next=ac.currentTime+.08}const t=ac.currentTime;busA.gain.setTargetAtTime(m?0:1,t,.12);busB.gain.setTargetAtTime(m?1:0,t,.12)},
  stop(){playing=false},
  heat(h){if(ac)crowdG.gain.setTargetAtTime(.025+h*.13,ac.currentTime,.25)},
  hit(p=1){if(!ac)return;nz(.09,1800,.5*p,sfx,'bandpass');th(120,45,.14,.6*p)},
  chop(){if(!ac)return;nz(.06,3200,.8,sfx,'highpass');nz(.12,900,.5,sfx)},
  slam(p=1){if(!ac)return;th(95,32,.45,1.1*p);nz(.3,260,.9*p,sfx,'lowpass');nz(.08,2000,.3*p,sfx)},
  whoosh(){if(ac)nz(.22,900,.22,sfx,'bandpass',2600)},
  bell(n=1){if(!ac)return;for(let i=0;i<n;i++)for(const [f,g] of[[820,.3],[1230,.2],[2110,.12],[2790,.07]])tn(f,ac.currentTime+i*.28,1.6,g,'sine',sfx)},
  mist(){if(ac){nz(.8,3800,.35,sfx,'highpass');th(60,40,.8,.4)}},
  clang(){if(ac)for(const f of[620,1490,2330,3170])tn(f,ac.currentTime,.4,.13,'triangle',sfx)},
  rope(){if(ac){th(210,70,.22,.5);nz(.12,1200,.25,sfx,'bandpass')}},
  boo(){if(ac){for(const f of[150,172,196])tn(f,ac.currentTime+Math.random()*.1,1.1,.05,'sawtooth',sfx);nz(1.1,420,.3,sfx,'bandpass')}},
  ui(){if(ac){tn(660,ac.currentTime,.1,.12,'triangle',sfx);tn(990,ac.currentTime+.06,.14,.12,'triangle',sfx)}},
  warn(r){if(ac){tn(r?440:880,ac.currentTime,.12,.16,'square',sfx);r&&tn(440,ac.currentTime+.15,.12,.16,'square',sfx)}},
  morph(){if(!ac)return;const t=ac.currentTime;for(let i=0;i<9;i++)taiko(t+i*(.17-i*.011),.25+i*.07,sfx);taiko(t+1.3,1.3,sfx)},
  cheer(){if(!ac)return;const t=ac.currentTime;crowdG.gain.cancelScheduledValues(t);crowdG.gain.setTargetAtTime(.3,t,.08);crowdG.gain.setTargetAtTime(.06,t+.9,.7)}
};
function env(t,d,g,b){const e=ac.createGain();e.gain.setValueAtTime(0.0001,t);e.gain.linearRampToValueAtTime(g,t+.004);e.gain.exponentialRampToValueAtTime(.0008,t+d);e.connect(b);return e}
function tn(f,t,d,g,ty,b){const o=ac.createOscillator();o.type=ty;o.frequency.value=f;o.connect(env(t,d,g,b));o.start(t);o.stop(t+d+.05);return o}
function th(f0,f1,d,g,t=ac.currentTime,b=sfx){const o=tn(f0,t,d,g,'sine',b);o.frequency.exponentialRampToValueAtTime(f1,t+d*.6)}
function nz(d,f,g,b,ty='bandpass',f2,t=ac.currentTime){const s=ac.createBufferSource();s.buffer=noise;const q=ac.createBiquadFilter();q.type=ty;q.frequency.setValueAtTime(f,t);if(f2)q.frequency.linearRampToValueAtTime(f2,t+d);s.connect(q);q.connect(env(t,d,g,b));s.start(t,Math.random());s.stop(t+d+.05)}
function taiko(t,g,b){th(105,48,.42,g,t,b);nz(.05,900,g*.35,b,'bandpass',0,t)}
function gtr(n,t,d,b){for(const k of[0,7,12])for(const c of[-6,6]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=hz(n+k);o.detune.value=c;o.connect(env(t,d,.13,dist[b]));o.start(t);o.stop(t+d+.05)}}
function sham(n,t,g=.3){const o=ac.createOscillator();o.type='sawtooth';const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(3400,t);f.frequency.exponentialRampToValueAtTime(900,t+.2);o.frequency.setValueAtTime(hz(n)*1.025,t);o.frequency.exponentialRampToValueAtTime(hz(n),t+.03);o.connect(f);f.connect(env(t,.34,g*1.6,busB));o.start(t);o.stop(t+.4);nz(.025,2600,g*.9,busB,'bandpass',0,t)}
function lead(n,t,d){const o=tn(hz(n),t,d,.085,'square',busA);o.detune.setValueAtTime(-30,t);o.detune.linearRampToValueAtTime(0,t+.05);tn(hz(n)*1.004,t,d,.06,'sawtooth',busA)}
// 表の曲（明るいロック）8小節 ／ 裏の曲（三味線・太鼓・ギター）8小節
const CH=[40,40,45,47,49,45,47,47];
const LD='B.B.c.e...g.f.e.|c...B.G...B.....|c.c.e.a...g.e.c.|d.f.a.f.b.......|g...f.e.c...e...|a.a.g.e.c...e...|f.f.e.f.b...a...|b.....a.f.......'.split('|');
const NM={G:68,B:71,c:73,d:75,e:76,f:78,g:80,a:81,b:83};
const SHM=['E.EF.EB.A.BA.F.E','E.EF.EB.c.B.A...','A.AB.Ac.B.cB.A.F','E.FE.CB,...E.F.A.'.replace(',',''),'e.ee.fe.c.B.c.e.','e.fe.cB.A.F.A.B.','c.Bc.BA.F.AF.E.F','E.E.E.EFE.......'];
const SN={E:64,F:65,A:69,B:71,c:72,e:76,f:77,C:60};
function tick(){if(!playing||ac.state!=='running')return;if(next<ac.currentTime-.3)next=ac.currentTime+.05;
  while(next<ac.currentTime+.16){const bpm=mode?138:152,d=60/bpm/4,s=step%16,b=Math.floor(step/16)%8,t=next;
    if(!mode){if(s%8===0||s===10)th(130,45,.16,.75,t,busA);if(s%8===4)nz(.15,1900,.5,busA,'bandpass',0,t);if(s%2===0)nz(.035,8000,.13,busA,'highpass',0,t);if(step%128===0)nz(1,5000,.25,busA,'highpass',0,t);
      if([0,3,6,8,11,14].includes(s))gtr(CH[b],t,d*(s%8===6?1.8:2.6),0);if(s%2===0)tn(hz(CH[b]-12+(s===14?7:0)),t,d*1.8,.26,'triangle',busA);const n=NM[LD[b][s]];if(n)lead(n,t,d*3)}
    else{if([0,3,6,8,12].includes(s))taiko(t,s%8?.5:.95,busB);if(b%4===3&&s>=8)taiko(t,.3+(s-8)*.06,busB);if([4,12].includes(s))nz(.05,2400,.4,busB,'bandpass',0,t);if(s===0)gtr([40,40,45,41,40,45,41,40][b],t,d*(b%2?8:14),1);if(b>3&&[8,11,14].includes(s))gtr([40,45,41,40][b-4],t,d*2,1);const n=SN[SHM[b][s]];if(n)sham(n,t,s%4?.24:.33)}
    step++;next+=d}}
