// Quest 화면 시안 찍기 (실제 앱, IWER 에뮬레이터): node quest_mockup.js http://localhost:8000/quest/ [출력 폴더]
const path=require('path'),fs=require('fs');const {createRequire}=require('module');
const {chromium}=createRequire(path.join(require('child_process').execSync('npm root -g').toString().trim(),'x'))('playwright');
const IWER=fs.readFileSync(require.resolve('iwer/build/iwer.min.js'),'utf8');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const OUT=process.argv[3]||'/tmp/claude-0/s/814749924461/scratchpad/qmock';fs.mkdirSync(OUT,{recursive:true});
const ROOM=`html,body{background:linear-gradient(180deg,#b9b4aa 0%,#cfc9be 47%,#8d8478 48%,#6f675c 100%) !important} #start{display:none !important}`;
const only=process.argv[4]?process.argv[4].split(','):null;
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader']});const page=await (await b.newContext({viewport:{width:1500,height:1000}})).newPage();
 page.on('console',m=>{if(m.type()==='error'&&!/TUNNEL|Failed to load resource/.test(m.text()))console.log('ERR',m.text())});
 page.on('pageerror',e=>console.log('PAGEERR',e.message));
 await page.addInitScript(IWER+`;window.__dev=new IWER.XRDevice(IWER.metaQuest3);window.__dev.installRuntime({forceInstall:true});window.__dev.fovy=${process.env.FOVY||'80'}*Math.PI/180;`);
 await page.goto(process.argv[2]);await sleep(5000);await page.click('#start-btn');await sleep(4000);
 await page.addStyleTag({content:ROOM});
 await page.evaluate(()=>{const c=window.__R.domElement;c.style.background='transparent';window.__R.setClearAlpha?.(0);});
 const look=async(yaw,pitch=-0.2)=>{await page.evaluate(([y,p])=>{const d=window.__dev;d.position.set(0,1.6,0);
   const qy=[0,Math.sin(y/2),0,Math.cos(y/2)],qx=[Math.sin(p/2),0,0,Math.cos(p/2)];
   const m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
   const q=m(qy,qx);d.quaternion.set(...q);
   const c=d.controllers;c.right.position.set(0.25,1.0,-0.3);c.left.position.set(-0.25,1.0,-0.3);c.right.quaternion.set(-0.5,0,0,0.866);c.left.quaternion.set(-0.5,0,0,0.866);},[yaw,pitch]);await sleep(1200);};
 const shot=async(name,yaw=0,pitch=-0.2)=>{ if(only&&!only.includes(name.split('_')[0]))return; await look(yaw,pitch);await page.screenshot({path:`${OUT}/${name}.png`});console.log('찍음',name);};
 const ev=(f,a)=>page.evaluate(f,a);
 // 1. 처음: Si, 구조 탭, 제안
 await ev(()=>window.__select(window.__DATA.findIndex(d=>d.key==='Si')));await sleep(1500);
 await shot('1_front',0);await shot('1_left',0.5);await shot('1_right',-0.5);await shot('1_down',0,-0.55);
 // 2. TiO2: AI 답 + 이어 묻기, 왼쪽은 측정(XRD) 탭
 await ev(()=>{window.__select(window.__DATA.findIndex(d=>d.key==='TiO2'));});await sleep(1200);
 await ev(()=>{const A=window.__A;A.thread.push({q:'루타일에서 Ti 배위수는?',a:'루타일에서 Ti는 산소 여섯 개에 둘러싸인 팔면체 자리에 있습니다. 팔면체는 c축을 따라 모서리를 나누며 사슬을 만들고, 이웃 사슬과는 꼭짓점을 나눕니다. 화면에 다면체를 켜 두었습니다. Ti–O 거리는 두 종류로, 팔면체가 조금 찌그러져 있습니다.',changes:['다면체 켬','XRD 열기']});A.err='';A.followups=['아나타제와 비교해줘','(110)면은?','XRD 보여줘'];const S=window.__S;S.poly=true;S.xrd=true;S.mtab='xrd';S.plane=true;S.hkl=[1,1,0];window.__emit('agent');window.__emit('view');});
 await sleep(2000);await shot('2_front',0);await shot('2_left',0.5);await shot('2_right',-0.5);
 // 3. 계산 탭 (목록)
 await ev(()=>{window.__S.xrd=false;window.__emit('view');window.__vr().setTab('calc');});await sleep(1500);await shot('3_left',0.5);
 // 4. 원자 편집 (Si 한 원자 고르기)
 await ev(()=>{window.__select(window.__DATA.findIndex(d=>d.key==='Si'));});await sleep(1200);
 await ev(()=>window.__scene.pickAtom?.(0));await sleep(1200);await shot('4_left',0.5);
 // 5. 물질 고르기
 await ev(()=>window.__vr().openPicker(true));await sleep(1500);await shot('5_front',0,-0.1);
 await b.close();
})();
