// Quest 패널 정면 근접 촬영 (글자 줄, 기준선 확인용): node quest_closeup.js http://localhost:8000/quest/ [출력 폴더]
const path=require('path'),fs=require('fs');const {createRequire}=require('module');
const {chromium}=createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(),'x'))('playwright');
const IWER=fs.readFileSync(require.resolve('iwer/build/iwer.min.js'),'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=process.argv[3]||'/tmp/claude-0/s/814749924461/scratchpad/close';fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader']});const page=await (await b.newContext({viewport:{width:1400,height:1000}})).newPage();
 page.on('pageerror',e=>console.log('PAGEERR',e.message));
 await page.addInitScript(IWER+`;window.__dev=new IWER.XRDevice(IWER.metaQuest3);window.__dev.installRuntime({forceInstall:true});window.__dev.fovy=34*Math.PI/180;`);
 await page.goto(process.argv[2]);await sleep(5000);await page.click('#start-btn');await sleep(4000);
 await page.evaluate(()=>{window.__A.err='';window.__emit('agent');});
 // 창 가운데를 정면으로 본다 (머리 위치는 그대로, 방향만)
 const aim=async key=>{await page.evaluate(k=>{const v=window.__vr(),g=v.groups[k],d=window.__dev;g.updateMatrixWorld(true);
   const C=g.position.constructor,c=new C();const fr=g.children[0];const sz=fr.size?.value||[0,0];
   // 무리 원점 = 창 기준점 (도구 막대는 위 가장자리) → 창 가운데로
   const off=new C(0,(k==='strip'||k==='hint')?-sz[1]*0.0005:0,0).applyQuaternion(g.getWorldQuaternion(new g.quaternion.constructor()));
   c.setFromMatrixPosition(g.matrixWorld).add(off);
   d.position.set(0,1.6,0);const dx=c.x,dy=c.y-1.6,dz=c.z;const yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
   const qy=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],qx=[Math.sin(pitch/2),0,0,Math.cos(pitch/2)];
   const m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
   d.quaternion.set(...m(qy,qx));},key);await sleep(1300);};
 const shot=async(name,key)=>{await aim(key);await page.screenshot({path:`${OUT}/${name}.png`});console.log('찍음',name);};
 const ev=(f,a)=>page.evaluate(f,a);
 const sel=async k=>{await ev(k=>window.__select(window.__DATA.findIndex(d=>d.key===k)),k);await sleep(1500);};
 await sel('Si');
 await shot('strip_si','strip');await shot('left_struct_si','left');await shot('right_start','right');
 await ev(()=>window.__vr().setTab('plane'));await sleep(800);await shot('left_plane_si','left');
 await sel('TiO2');await shot('strip_tio2','strip');
 await ev(()=>window.__vr().setTab('meas'));await sleep(1500);await shot('left_xrd_tio2','left');
 await ev(()=>{const A=window.__A;A.thread.push({q:'루타일에서 Ti 배위수는?',a:'루타일에서 Ti는 산소 여섯 개에 둘러싸인 팔면체 자리에 있습니다. 팔면체는 c축을 따라 모서리를 나누며 사슬을 만들고, 이웃 사슬과는 꼭짓점을 나눕니다.',changes:['다면체 켬','XRD 열기']});A.followups=['아나타제와 비교해줘','(110)면은?','XRD 보여줘'];window.__emit('agent');});
 await sleep(1200);await shot('right_answer','right');
 await ev(()=>window.__vr().setTab('calc'));await sleep(1000);await shot('left_calc','left');
 await sel('Si');await ev(()=>window.__scene.pickAtom?.(0));await sleep(1200);await shot('left_atom','left');await ev(()=>window.__scene.unpick?.());
 await ev(()=>window.__vr().openPicker(true));await sleep(1500);await shot('picker','picker');await ev(()=>window.__vr().openPicker(false));
 await sel('Mg');await shot('strip_mg','strip');
 await b.close();
})();
