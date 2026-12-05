(function() {
    'use strict';
    const E=window.ForestDefense,canvas=document.getElementById('battle'),ctx=canvas.getContext('2d');
    let state=E.create(),selectedType='arrow',selectedSlot=-1,paused=false,speed=1,last=0,accumulator=0,wasState='ready';
    const $=id=>document.getElementById(id);
    const motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reducedMotion=()=>!!motionPreference?.matches;
    const feedback=window.GameFeedback?.create({host:$('td-feedback'),key:'mylog-game-feedback-v1'});
    function pulse(element) {
        if(!element||reducedMotion()||!element.animate)return;
        element.getAnimations?.().forEach(animation=>{animation.finished?.catch(()=>{});animation.cancel();});
        const animation=element.animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
        animation.finished?.catch(()=>{});
    }
    const SAVE_KEY='mylog-forest-defense-checkpoint-v2';
    let restoredCheckpoint=false,legacyCheckpoint=false,expectedCheckpoint,checkpointIssue='',checkpointCurrent=false;
    const mission=()=>E.mission(state.level);
    const STARS_KEY='mylog-forest-tactics-stars-v1';
    let bestStars={};
    function readStars() {
        const raw=localStorage.getItem(STARS_KEY), stars={};
        let saved;
        try {saved=JSON.parse(raw);}catch(_){return stars;}
        if(saved&&typeof saved==='object'&&!Array.isArray(saved)) {
            for(let i=1;i<=E.LEVEL_COUNT;i++)if(Number.isInteger(saved[i])&&saved[i]>=1&&saved[i]<=3)stars[i]=saved[i];
        }
        return stars;
    }
    try {bestStars=readStars();}catch(_){}
    function recordStars() {
        const stars=E.rating(state),level=state.level;
        if(!stars)return;
        let saved;
        try {saved=readStars();}catch(_){bestStars[level]=Math.max(stars,bestStars[level]||0);return;}
        bestStars=saved;
        if(stars<=(saved[level]||0))return;
        saved[level]=stars;
        try {localStorage.setItem(STARS_KEY,JSON.stringify(saved));}catch(_){}
    }

    function restoreCheckpoint(raw) {
        if(typeof raw!=='string'||raw.length>5000)return null;
        try {
            const data=JSON.parse(raw),n=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
            if(data.version===1&&n(data.level,1,E.LEVEL_COUNT))return E.create(data.level,{classic:true});
            if(data.version!==2||!n(data.level,1,E.LEVEL_COUNT)||!n(data.wave,0,E.WAVES_PER_LEVEL)||!n(data.gold,0,1000000)||!n(data.health,1,20)||!n(data.kills,0,1000000)||!n(data.built,0,1000000)||!n(data.leaks,0,1000000)||!['ready','cleared','won'].includes(data.state)||!Array.isArray(data.towers)||data.towers.length!==E.SLOTS.length)return null;
            if((data.state==='ready'&&data.wave>=E.WAVES_PER_LEVEL)||(data.state==='cleared'&&(data.wave!==E.WAVES_PER_LEVEL||data.level===E.LEVEL_COUNT))||(data.state==='won'&&(data.wave!==E.WAVES_PER_LEVEL||data.level!==E.LEVEL_COUNT)))return null;
            if(!data.towers.every(t=>t===null||(t&&Object.hasOwn(E.TYPES,t.type)&&n(t.level,1,3)&&(t.level<3||['power','reach'].includes(t.branch)))))return null;
            const next=E.create(data.level,{classic:data.pilot!==1});
            Object.assign(next,{built:data.built,leaks:data.leaks,wave:data.wave,gold:data.gold,health:data.health,kills:data.kills,state:data.state,towers:data.towers.map(t=>t?{type:t.type,level:t.level,branch:t.branch,cooldown:0,angle:-Math.PI/2}:null)});
            return next;
        } catch(_){return null;}
    }
    const savedNote='已保存备战点 · 可关闭后继续';
    const readIssue='无法读取存档 · 本页进度未保存';
    const writeIssue='无法保存本页进度 · 请勿关闭页面';
    function showCheckpointNote(text) { const node=$('checkpoint-note'); if(node.textContent!==text)node.textContent=text; }
    try {
        const raw=localStorage.getItem(SAVE_KEY);
        const legacy=raw===null?localStorage.getItem('mylog-forest-defense-checkpoint-v1'):null;
        const checkpoint=restoreCheckpoint(raw??legacy);
        if(checkpoint){
            expectedCheckpoint=raw;state=checkpoint;restoredCheckpoint=true;wasState=state.state;
            legacyCheckpoint=raw===null||JSON.parse(raw).version===1;
            checkpointCurrent=!legacyCheckpoint;
        } else if(raw===null&&legacy===null)expectedCheckpoint=null;
        else checkpointIssue='存档无法识别 · 本页不会覆盖原存档';
    } catch(_) {checkpointIssue=readIssue;}
    function canSaveCheckpoint() {
        if(expectedCheckpoint===undefined){showCheckpointNote(checkpointIssue);return false;}
        try {
            if(localStorage.getItem(SAVE_KEY)===expectedCheckpoint)return true;
        } catch(_) {showCheckpointNote(readIssue);return false;}
        expectedCheckpoint=undefined;
        checkpointIssue='其他页面已更改存档 · 本页不会覆盖较新的进度';
        showCheckpointNote(checkpointIssue);
        return false;
    }
    function saveCheckpoint() {
        if(!['ready','cleared','won'].includes(state.state))return;
        checkpointCurrent=false;
        if(!canSaveCheckpoint())return;
        try {
            const raw=JSON.stringify({version:2,...(state.pilot?{pilot:1}:{}),built:state.built,leaks:state.leaks,level:state.level,wave:state.wave,gold:state.gold,health:state.health,kills:state.kills,state:state.state,towers:state.towers.map(t=>t?{type:t.type,level:t.level,...(t.branch?{branch:t.branch}:{})}:null)});
            localStorage.setItem(SAVE_KEY,raw);
            expectedCheckpoint=raw;checkpointCurrent=true;
            showCheckpointNote(savedNote);
        } catch(_) {showCheckpointNote(writeIssue);}
    }

    const terrain=document.createElement('canvas');
    terrain.width=1000;
    terrain.height=600;
    const g=terrain.getContext('2d');
    let seed=73191;
    function rnd() {
        seed=(seed*1664525+1013904223)>>>0;
        return seed/4294967296;
    }
    function ellipse(c,x,y,rx,ry,color) {
        c.fillStyle=color;
        c.beginPath();
        c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
        c.fill();
    }
    function poly(c,points,color,stroke) {
        c.beginPath();
        points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));
        c.closePath();
        c.fillStyle=color;
        c.fill();
        if(stroke) {
            c.strokeStyle=stroke;
            c.lineWidth=2;
            c.stroke();
        }
    }
    // Layered, irregular silhouettes keep the forest painterly instead of geometric.
    function tree(c,x,y,size,variant) {
        const shadow = c.createRadialGradient(x+10,y+3,2,x+10,y+3,size*.55);
        shadow.addColorStop(0,'#102c29aa');
        shadow.addColorStop(1,'#102c2900');
        ellipse(c,x+10,y+3,size*.62,size*.24,shadow);
        const bark=c.createLinearGradient(x-5,0,x+5,0);
        bark.addColorStop(0,'#423d2c'); bark.addColorStop(.4,'#988054'); bark.addColorStop(1,'#514b31');
        poly(c,[[x-7,y+2],[x-4,y-size*.7],[x+4,y-size*.7],[x+7,y+2]],bark);
        for(let k=0;k<4;k++) {
            const yy=y-size*(.13+k*.19),w=size*(.43-k*.078),tip=yy-size*.43;
            c.save();
            c.shadowColor='#12382b88'; c.shadowBlur=5; c.shadowOffsetY=4;
            c.beginPath(); c.moveTo(x,tip);
            // Small downward boughs break every formerly straight triangular edge.
            for(let j=1;j<=5;j++) {
                const py=tip+(yy-tip)*j/5, pw=w*j/5;
                c.quadraticCurveTo(x-pw*.57,py-4,x-pw,py+2);
                c.lineTo(x-pw*.66,py-1);
            }
            c.quadraticCurveTo(x-w*.4,yy+8,x,yy+5);
            c.quadraticCurveTo(x+w*.55,yy+8,x+w,yy+2);
            for(let j=5;j>0;j--) {
                const py=tip+(yy-tip)*j/5,pw=w*j/5;
                c.lineTo(x+pw*.66,py-1);
                c.quadraticCurveTo(x+pw*.8,py-6,x+w*(j-1)/5,tip+(yy-tip)*(j-1)/5);
            }
            c.closePath();
            const foliage=c.createLinearGradient(x-w,tip,x+w,yy);
            foliage.addColorStop(0,variant?'#8db874':'#8cab62');
            foliage.addColorStop(.32,variant?'#4d896a':'#649252');
            foliage.addColorStop(.7,variant?'#24594d':'#386c43');
            foliage.addColorStop(1,'#173e37');
            c.fillStyle=foliage; c.fill(); c.shadowBlur=0; c.shadowOffsetY=0;
            c.strokeStyle='#bcce7a40'; c.lineWidth=.8;
            for(let j=0;j<28;j++) {
                const t=rnd(),xx=x+(rnd()-.5)*w*1.5*t,py=tip+(yy-tip)*t;
                c.beginPath();c.moveTo(xx,py);c.lineTo(xx-3,py+3);c.stroke();
            }
            c.restore();
        }
        // Mossy roots and light catching the forest floor.
        ellipse(c,x-5,y+3,7,2,'#a8b85d80');
    }
    function rock(c,x,y,s) {
        ellipse(c,x+3,y+4,s,s*.4,'#132f2344');
        const stone=c.createLinearGradient(x-s,y-s,x+s,y+s*.3);
        stone.addColorStop(0,'#c0c4ae'); stone.addColorStop(.4,'#82958a'); stone.addColorStop(1,'#405a56');
        poly(c,[[x-s,y],[x-s*.65,y-s*.8],[x+s*.15,y-s],[x+s*.8,y-s*.45],[x+s,y],[x+s*.3,y+s*.22]],stone);
        poly(c,[[x-s,y],[x-s*.65,y-s*.8],[x+s*.15,y-s],[x,y-s*.15]],'#91a09a');
        poly(c,[[x,y-s*.15],[x+s*.15,y-s],[x+s*.8,y-s*.45],[x+s,y]],'#536865');
        for(let i=0;i<9;i++) {
            const px=x-s*.6+(i%3)*s*.22, py=y-s*.45+Math.floor(i/3)*s*.07;
            ellipse(c,px,py,s*.14,s*.055,i%2?'#acb77488':'#6d874c99');
        }
        c.strokeStyle='#d0d2b86b';c.lineWidth=.8;c.beginPath();c.moveTo(x-s*.62,y-s*.78);c.lineTo(x+s*.1,y-s*.95);c.stroke();
    }
    function distanceToPath(x,y) {
        return Math.min(...mission().path.slice(1).map((p,i)=> {
            const a=mission().path[i],dx=p[0]-a[0],dy=p[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
            return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
        }));
    }
    function drawTerrain() {
        seed=73191+state.level*113;
        g.clearRect(0,0,1000,600);
        const grad=g.createLinearGradient(0,0,0,600);
        grad.addColorStop(0,'#355f47');
        grad.addColorStop(.5,'#6b8a46');
        grad.addColorStop(1,'#3c6947');
        g.fillStyle=grad;
        g.fillRect(0,0,1000,600);
        for(let i=0; i<5000; i++) {
            let x=rnd()*1000,y=rnd()*600;
            ellipse(g,x,y,1+rnd()*5,1+rnd()*2,['#b3bf5b30','#d1d07928','#193e352b'][i%3]);
        }
        for(let i=0;i<35;i++) {
            const x=rnd()*1000,y=rnd()*600,r=30+rnd()*100;
            const light=g.createRadialGradient(x,y,1,x,y,r);
            light.addColorStop(0,'#d8ce6927');light.addColorStop(1,'#cbd57200');
            ellipse(g,x,y,r,r*.6,light);
        }
        // A cool blue river and bright waterfall frame the upper forest.
        g.beginPath();
        g.moveTo(910,-40);
        g.bezierCurveTo(850,80,1030,120,985,235);
        g.bezierCurveTo(950,305,1050,420,1060,650);
        g.lineWidth=105;
        g.strokeStyle='#354d48';
        g.stroke();
        g.lineWidth=77;
        g.strokeStyle='#3b8f9c';
        g.stroke();
        g.lineWidth=53;
        g.strokeStyle='#62bac2';
        g.stroke();
        for(let i=0; i<80; i++) {
            let x=890+rnd()*110,y=rnd()*270;
            g.strokeStyle='#c5f4dd60';
            g.lineWidth=1;
            g.beginPath();
            g.moveTo(x,y);
            g.lineTo(x+14+rnd()*13,y-4);
            g.stroke();
        }
        // Rounded ochre track, with raised earth and a softly lit center.
        g.lineCap='round';
        g.lineJoin='round';
        for(const [w,color] of [[91,'#354f3280'],[79,'#9c8e54'],[68,'#cfb57a'],[53,'#dec48b']]) {
            g.beginPath();
            mission().path.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));
            g.strokeStyle=color;
            g.lineWidth=w;
            g.stroke();
        }
        for(let i=0; i<700; i++) {
            let x=rnd()*1000,y=rnd()*600,d=distanceToPath(x,y);
            if(d<29) {
                ellipse(g,x,y,1+rnd()*2.5,.6+rnd(),rnd()>.5?'#f4dda265':'#9b82443d');
            }
            else if(d<53) {
                ellipse(g,x,y,2+rnd()*5,1+rnd()*3,'#89994e');
                g.strokeStyle=i%2?'#cad582':'#a8bf62';g.lineWidth=1;
                for(let blade=0;blade<3;blade++) {g.beginPath();g.moveTo(x+blade*2,y);g.quadraticCurveTo(x+blade*2-2,y-4,x+blade*2-4,y-7-rnd()*4);g.stroke();}
            }
        }
        const decor=[];
        for(let i=0; i<320; i++) {
            let x=rnd()*1000,y=rnd()*620;
            let nearSlot=mission().slots.some(p=>Math.hypot(x-p[0],y-p[1])<65);
            if(distanceToPath(x,y)<65||nearSlot||x>890&&y<300)continue;
            decor.push( {
                x,y,s:35+rnd()*65,type:rnd()
            });
        }
        decor.sort((a,b)=>a.y-b.y).forEach(d=>d.type>.19?tree(g,d.x,d.y,d.s,d.type>.65):rock(g,d.x,d.y,d.s*.3));
        for(let i=0; i<180; i++) {
            let x=rnd()*970,y=rnd()*600;
            if(distanceToPath(x,y)<45||mission().slots.some(p=>Math.hypot(x-p[0],y-p[1])<30))continue;
            g.strokeStyle='#81a35b';
            g.beginPath();
            g.moveTo(x,y);
            g.lineTo(x+2,y-7);
            g.stroke();
            ellipse(g,x+2,y-8,2.3,2.3,i%3?'#f4df8a':'#e9eee2');
        }
        mission().slots.forEach(([x,y])=> {
            ellipse(g,x,y+8,36,19,'#334b2d66');
            ellipse(g,x,y+3,31,17,'#adac7e');
            ellipse(g,x,y,27,14,'#c8c28f');
            for(let i=0; i<7; i++) {
                let a=i/7*Math.PI*2;
                rock(g,x+Math.cos(a)*29,y+Math.sin(a)*13,4);
            }
        });
        // Timber cave mouth and the final stone keep.
        rock(g,24,147,66);
        ellipse(g,15,153,31,41,'#172b28');
        g.fillStyle='#775d39';
        g.fillRect(0,107,52,11);
        g.fillRect(42,108,9,74);
        g.strokeStyle='#b38d4d';
        g.lineWidth=2;
        g.strokeRect(42,108,9,74);
        for(let x=938; x<1000; x+=29) {
            g.fillStyle='#82928b';
            g.fillRect(x,282,27,74);
            g.fillStyle='#a1aca0';
            g.fillRect(x-2,272,31,15);
            g.fillStyle='#546c64';
            g.fillRect(x+4,295,9,20);
        }
        for(let row=0;row<6;row++) {
            const yy=285+row*12;
            g.strokeStyle='#40595088';g.lineWidth=1;g.beginPath();g.moveTo(938,yy);g.lineTo(1000,yy);g.stroke();
            for(let xx=938+(row%2)*9;xx<1000;xx+=18){g.beginPath();g.moveTo(xx,yy);g.lineTo(xx,yy+12);g.stroke();}
            g.strokeStyle='#ccd3bc66';g.beginPath();g.moveTo(939,yy+2);g.lineTo(999,yy+2);g.stroke();
        }
        g.fillStyle='#4c5549';
        g.fillRect(966,318,34,40);
        g.strokeStyle='#2f453c';g.lineWidth=3;for(let xx=972;xx<1000;xx+=7){g.beginPath();g.moveTo(xx,320);g.lineTo(xx,355);g.stroke();}
        g.fillStyle='#9e4440';
        g.fillRect(943,286,13,38);
        poly(g,[[943,324],[949,316],[956,324]],'#9e4440');
    }
    function tower(c,t,x,y) {
        const selected=selectedSlot===mission().slots.findIndex(p=>p[0]===x&&p[1]===y);
        if(selected) {
            const st=E.stats(t);
            ellipse(c,x,y,st.range,st.range,'#92d6c21a');
            c.strokeStyle='#d8edb98c';
            c.setLineDash([7,6]);
            c.beginPath();
            c.arc(x,y,st.range,0,Math.PI*2);
            c.stroke();
            c.setLineDash([]);
        }
        ellipse(c,x+4,y+9,31,13,'#142b2766');
        poly(c,[[x-25,y],[x-22,y-38],[x+21,y-38],[x+25,y],[x,y+12]],'#7d9188','#364e46');
        poly(c,[[x-25,y],[x-22,y-38],[x,y-31],[x,y+12]],'#a3b0a0');
        for(let k=0; k<3; k++) {
            c.strokeStyle='#4e665a';
            c.beginPath();
            c.moveTo(x-22,y-k*12);
            c.lineTo(x,y+8-k*12);
            c.lineTo(x+23,y-k*12);
            c.stroke();
        }
        for(let row=0;row<3;row++) {
            for(let col=0;col<3;col++) {
                const bx=x-21+col*14+(row%2)*5,by=y-32+row*12;
                if(bx>x+18)continue;
                c.strokeStyle='#40594c99';c.lineWidth=1;c.beginPath();c.moveTo(bx,by);c.lineTo(bx,by+8);c.stroke();
                c.strokeStyle='#d7dfc46b';c.beginPath();c.moveTo(bx+2,by);c.lineTo(Math.min(x+19,bx+11),by+2);c.stroke();
            }
        }
        ellipse(c,x-12,y+3,8,3,'#7e98586b');
        ellipse(c,x,y-37,27,13,'#826644');
        ellipse(c,x,y-41,26,12,'#d3b77a');
        for(let k=0; k<5; k++) {
            let a=k/5*Math.PI*2;
            c.fillStyle='#d2bb83';
            c.fillRect(x+Math.cos(a)*22-5,y-46+Math.sin(a)*9,10,10);
        }
        poly(c,[[x-7,y-28],[x+7,y-25],[x+7,y-5],[x,y-10],[x-7,y-6]],E.TYPES[t.type].color);
        if(t.type==='magic') {
            let glow=c.createRadialGradient(x,y-68,1,x,y-68,30);
            glow.addColorStop(0,'#72eaff88');
            glow.addColorStop(1,'#39baff00');
            c.fillStyle=glow;
            c.fillRect(x-30,y-98,60,60);
            poly(c,[[x,y-91],[x-12,y-69],[x,y-51],[x+12,y-69]],'#55d7f0','#c7fcff');
            poly(c,[[x,y-91],[x-12,y-69],[x,y-65]],'#a4f4ff');
            poly(c,[[x,y-91],[x+12,y-69],[x,y-65]],'#268aca');
            c.strokeStyle='#ddffff';
            c.beginPath();
            c.moveTo(x,y-91);
            c.lineTo(x,y-51);
            c.stroke();
        }
        if(t.type==='arrow') {
            c.fillStyle='#4b6d38';
            c.fillRect(x-8,y-65,16,20);
            ellipse(c,x,y-72,8,8,'#f2ce91');
            poly(c,[[x-12,y-76],[x+12,y-76],[x+2,y-92]],'#86a74d');
            c.save();
            c.translate(x,y-60);
            c.rotate(t.angle);
            c.strokeStyle='#e6c585';
            c.lineWidth=3;
            c.beginPath();
            c.arc(9,0,14,-Math.PI/2,Math.PI/2);
            c.stroke();
            c.lineWidth=1;
            c.beginPath();
            c.moveTo(9,-14);
            c.lineTo(9,14);
            c.stroke();
            c.restore();
        }
        if(t.type==='cannon') {
            ellipse(c,x,y-49,17,12,'#735b35');
            c.save();
            c.translate(x,y-49);
            c.rotate(t.angle);
            c.fillStyle='#293f49';
            c.fillRect(-8,-11,37,22);
            c.fillStyle='#c39d5a';
            c.fillRect(0,-12,6,24);
            c.fillRect(23,-12,6,24);
            ellipse(c,29,0,5,11,'#172c32');
            c.restore();
        }
        if(t.branch){c.strokeStyle=t.branch==='reach'?'#86ecf3':'#ffb263';c.lineWidth=3;c.beginPath();c.ellipse(x,y-40,32,16,0,0,Math.PI*2);c.stroke();}
        for(let k=0;
        k<t.level;
        k++)ellipse(c,x-((t.level-1)*5)+k*10,y+14,3,3,'#ffdf7f');
    }
    function enemy(c,e) {
        const x=e.x,y=e.y,phase=reducedMotion()?0:Math.sin(state.time*11+e.id)*2,large=e.type==='brute'||e.type==='boss',s=e.type==='boss'?1.65:large?1.25:1;
        c.save();
        c.translate(x,y);
        c.scale(s,s);
        ellipse(c,2,6,13,5,'#18332855');
        c.strokeStyle='#463b2d';
        c.lineWidth=5;
        c.beginPath();
        c.moveTo(-5,-1);
        c.lineTo(-7,5+phase);
        c.moveTo(5,-1);
        c.lineTo(8,5-phase);
        c.stroke();
        ellipse(c,0,-8,large?12:8,11,large?'#90624a':'#665338');
        poly(c,[[-8,-19],[-18,-26],[-12,-12]],'#8ca34c');
        poly(c,[[8,-19],[18,-26],[12,-12]],'#8ca34c');
        ellipse(c,0,-20,large?12:10,10,e.slow?'#69b4a3':large?'#ac8c60':'#92ad49');
        ellipse(c,-4,-22,2,2,'#f6e8a1');
        ellipse(c,4,-22,2,2,'#f6e8a1');
        ellipse(c,-4,-22,1,1,'#29281b');
        ellipse(c,4,-22,1,1,'#29281b');
        if(large) {
            poly(c,[[-12,-26],[-8,-37],[-2,-27]],'#ddd1ac');
            poly(c,[[12,-26],[8,-37],[2,-27]],'#ddd1ac');
            c.fillStyle='#586e6b';
            c.fillRect(-13,-12,9,11);
        }
        else if(e.type==='runner') {
            poly(c,[[-9,-27],[0,-35],[11,-27]],'#8d4e3f');
        }
        c.strokeStyle='#6d4930';
        c.lineWidth=3;
        c.beginPath();
        c.moveTo(10,-9);
        c.lineTo(18,-22);
        c.stroke();
        c.fillStyle='#cccfac';
        c.fillRect(15,-24,6,5);
        c.fillStyle='#293d30';
        c.fillRect(-15,-44,30,5);
        c.fillStyle=e.type==='boss'?'#eebc65':'#ed8266';
        c.fillRect(-14,-43,28*Math.max(0,e.hp/e.maxHp),3);
        if(e.flash>0&&!reducedMotion())ellipse(c,0,-15,15,24,'#fff8c744');
        c.restore();
    }
    function draw() {
        ctx.clearRect(0,0,1000,600);
        ctx.drawImage(terrain,0,0);
        if(state.state==='ready'){
            ctx.strokeStyle='#fff1a5aa';ctx.lineWidth=3;
            const path=mission().path;
            for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],angle=Math.atan2(b[1]-a[1],b[0]-a[0]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-8,-7);ctx.lineTo(0,0);ctx.lineTo(-8,7);ctx.stroke();ctx.restore();}
        }
        const things=state.enemies.map(e=>( {
            y:e.y,draw:()=>enemy(ctx,e)
        }));
        state.towers.forEach((t,i)=> {
            if(t)things.push( {
                y:mission().slots[i][1],draw:()=>tower(ctx,t,...mission().slots[i])
            });
        });
        things.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
        state.effects.slice(-64).forEach(e=> {
            if(reducedMotion()&&e.type!=='breach')return;
            let f=reducedMotion()?0:1-e.life/e.max;
            if(e.type==='defeat'||e.type==='breach'){
                ctx.globalAlpha=1-f;ctx.strokeStyle=e.type==='breach'?'#ff806d':'#ffdf86';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,8+f*30,0,Math.PI*2);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.fillText(e.type==='breach'?'防线受损':'✦',e.x,e.y-20-f*18);ctx.globalAlpha=1;return;
            }
            ctx.globalAlpha=Math.min(1,e.life*8);
            ctx.strokeStyle=e.type==='magic'?'#99f5ff':e.type==='cannon'?'#ffce73':'#fff4bc';
            ctx.lineWidth=e.type==='magic'?3:2;
            if(e.type==='cannon') {
                ellipse(ctx,e.tx,e.ty,12+f*45,12+f*45,'#ffd36e55');
                ellipse(ctx,e.tx,e.ty,6+f*18,6+f*18,'#fff3ba99');
            }
            else {
                ctx.beginPath();
                ctx.moveTo(e.x,e.y);
                if(e.type==='magic')ctx.lineTo((e.x+e.tx)/2+12,(e.y+e.ty)/2-8);
                ctx.lineTo(e.tx,e.ty);
                ctx.stroke();
            }
            ctx.globalAlpha=1;
        });
    }
    const slotButtons=mission().slots.map(([x,y],i)=> {
        const b=document.createElement('button');
        b.className='td-slot';
        b.style.left=x/10+'%';
        b.style.top=y/6+'%';
        b.textContent='+';
        b.addEventListener('click',()=> {
            if(paused||['cleared','won','lost'].includes(state.state))return;
            selectedSlot=i;
            if(!state.towers[i]) {
                if(E.build(state,i,selectedType)){announce(`${i+1} 号位建成${E.TYPES[selectedType].name}。`);pulse(b);feedback?.play('success');saveCheckpoint();}
                else announce(`金币不足，${E.TYPES[selectedType].name}需要 ${E.TYPES[selectedType].cost} 金币。`);
            }
            sync();
        });
        $('slots').appendChild(b);
        return b;
    });
    function announce(text) {
        $('announcement').textContent=text;
        pulse($('announcement'));
    }
    function select(type) {
        selectedType=type;
        selectedSlot=-1;
        sync();
    }
    // Preview and confirmation use the engine's actual stats, not duplicated balance constants.
    const statNumber = value => String(Number(value.toFixed(2)));
    function upgradeDetails(t, branch='power') {
        const before=E.stats(t),next={...t,level:t.level+1};
        if(next.level===3)next.branch=branch;
        const after=E.stats(next);
        const parts=[`伤害 ${statNumber(before.damage)}→${statNumber(after.damage)}`,`射程 ${statNumber(before.range)}→${statNumber(after.range)}`];
        if(t.type==='magic'&&before.slow!==after.slow)parts.push(`减速 ${statNumber(before.slow)}→${statNumber(after.slow)}秒`);
        if(t.type==='cannon'&&before.splash!==after.splash)parts.push(`爆炸半径 ${statNumber(before.splash)}→${statNumber(after.splash)}`);
        return parts.join(' · ');
    }
    function purchaseUpgrade(branch='power') {
        const t=state.towers[selectedSlot];
        if(paused||!t||t.level>=3)return;
        const label=t.level===1?'升级成功':branch==='reach'?'控场专精':'强攻专精';
        const details=upgradeDetails(t,branch);
        if(!E.upgrade(state,selectedSlot,branch))return;
        announce(`${label}：${details}。`);
        feedback?.play('success');pulse(slotButtons[selectedSlot]);
        saveCheckpoint();sync();
    }
    const openings=[
        ['堵住弯道：3 号位炮塔、5 号位魔法塔；随后补一座单体塔对付首领。','先守前段：2 号位箭塔、5 号位魔法塔；重甲来前攒钱强化魔法塔。'],
        ['集中截击：2 号位魔法塔、1 号位箭塔；在快骑后续波次前加固入口。','两段接力：2 号位箭塔、5 号位魔法塔；在内湾补火力，别让快骑一口气冲到出口。'],
        ['先破甲：3、4 号位各一座魔法塔；第二波前补入口箭塔。','先抢清怪效率：1 号位箭塔、4 号位魔法塔；第二波前在中段补破甲。']
    ];
    const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
    const leakBreakdown=report=>report?.groups.map(g=>g.name+' ×'+g.count).join('、')||'';
    function pilotSettlement(report,breakdown) {
        if(!state.pilot)return '';
        if(state.state==='lost')return breakdown?'本波漏怪：'+breakdown+'。下局试试：'+report.tip:'';
        if(state.state!=='cleared'||E.rating(state)>=3)return '';
        if(breakdown)return `第 ${report.wave} 波漏怪：${breakdown}。下局试试：${report.tip}`;
        const gap=E.THREE_STAR_HEALTH-state.health;
        return gap>0?`离三星还差 ${gap} 点生命（需要 ${E.THREE_STAR_HEALTH} 点）。`:'';
    }
    function syncPilot(ended) {
        const tactic=$('pilot-tactics'),report=state.pilot?state.roundReport:null;
        tactic.hidden=!state.pilot||ended;
        if(state.pilot)openings[state.level-1].forEach((tip,i)=>setText($('pilot-plan-'+(i?'b':'a')),tip));
        const recap=$('pilot-recap'),result=$('pilot-result');
        const breakdown=leakBreakdown(report);
        const detail=breakdown?'第 '+report.wave+' 波漏怪：'+breakdown+'。'+report.tip:'';
        recap.hidden=!detail||ended;
        const settlement=pilotSettlement(report,breakdown);
        result.hidden=!settlement;
        setText(recap,recap.hidden?'':detail);
        setText(result,settlement);
    }
    function sync() {
        const ended=['cleared','won','lost'].includes(state.state);
        $('level').textContent=state.level;
        const {mapName,name,goal,buildLimit}=mission();
        $('mission-title').textContent=mapName+' · '+name;
        $('mission-goal').textContent=goal+(bestStars[state.level]?' · 最佳 '+'★'.repeat(bestStars[state.level]):'');
        const budget=$('mission-build-budget');
        const buildProgress=buildLimit==null?'':`累计已建 ${state.built}/${buildLimit}`+
            (state.built>buildLimit?'（已超限，本次无法获得三星）':
                state.built===buildLimit&&!ended?'（再建一座就超出三星建塔上限）':'');
        if(budget.textContent!==buildProgress)budget.textContent=buildProgress;
        budget.hidden=!buildProgress;
        $('mission-tip').textContent=mission().brief+' '+mission().tip;
        $('map-name').textContent=mission().mapName;
        $('wave-total').textContent='/'+E.WAVES_PER_LEVEL;
        const previewWave=state.pilot&&state.state==='running'?state.wave:Math.min(E.WAVES_PER_LEVEL,state.wave+1);
        const plan=E.wavePlan(state.level,previewWave,state.pilot);
        const mix=state.pilot?Object.entries(E.ENEMY_NAMES).map(([type,name])=>[name,plan.queue.filter(enemy=>enemy===type).length]).filter(([,n])=>n).map(([name,n])=>name+' ×'+n).join('、'):'';
        syncPilot(ended);
        $('wave-preview').textContent=ended?'本关结束 · 查看星级与下一关':(state.wave===E.WAVES_PER_LEVEL||state.pilot&&state.state==='running'?'当前：':'下一波：')+plan.label+' · '+(mix||plan.queue.length+' 个敌人')+' · '+plan.tip;
        document.querySelectorAll('[data-wave-step]').forEach((b,i)=>{const completed=['running','lost'].includes(state.state)?Math.max(0,state.wave-1):state.wave;b.classList.toggle('done',i<completed);b.classList.toggle('current',!ended&&i===completed);b.classList.toggle('failed',state.state==='lost'&&i===completed);const p=E.wavePlan(state.level,i+1,state.pilot);b.textContent=(i+1)+' '+({goblin:'♟',runner:'➶',brute:'⬟',boss:'♛'}[p.focus]);b.title=p.label+' · '+p.tip;b.setAttribute('aria-label','第 '+(i+1)+' 波 '+p.label+' · '+p.queue.length+' 个敌人');});
        $('health').textContent=state.health;
        $('gold').textContent=state.gold;
        $('wave').textContent=state.wave;
        document.querySelectorAll('[data-tower]').forEach(b=> {
            b.classList.toggle('selected',b.dataset.tower===selectedType);
            b.setAttribute('aria-pressed',b.dataset.tower===selectedType);
            b.disabled=ended;
        });
        slotButtons.forEach((b,i)=> {
            const t=state.towers[i];
            b.style.left=mission().slots[i][0]/10+'%';b.style.top=mission().slots[i][1]/6+'%';
            b.classList.toggle('built',!!t);
            setText(b,state.pilot&&!t?String(i+1):'+');
            b.classList.toggle('chosen',selectedSlot===i);
            b.disabled=paused||ended;
            b.setAttribute('aria-label',t?`${i+1} 号位 ${E.TYPES[t.type].name} ${t.level} 级，选择查看升级`:`${i+1} 号空建筑位，建造${E.TYPES[selectedType].name}，${E.TYPES[selectedType].cost} 金币`);
        });
        const t=state.towers[selectedSlot];
        $('selection-title').textContent=t?`${selectedSlot+1} 号 · ${E.TYPES[t.type].name} Lv.${t.level}`:E.TYPES[selectedType].name+' · 选择空地建造';
        $('selection-text').textContent=t?`伤害 ${statNumber(E.stats(t).damage)} · 射程 ${E.stats(t).range} · ${t.level===3?'已达最高等级':E.TYPES[t.type].description}`:E.TYPES[selectedType].description+'，点 + 建造。';
        $('upgrade').hidden=!t;
        $('upgrade').disabled=!t||t.level>=3||state.gold<E.upgradeCost(t)||paused||ended;
        $('upgrade').textContent=t?(t.level>=3?'已满级':t.level===2?`强攻专精 ◈ ${E.upgradeCost(t)}`:`升级 ◈ ${E.upgradeCost(t)} [U]`):'升级';
        $('specialize').hidden=!t||t.level!==2;
        $('specialize').disabled=!t||state.gold<E.upgradeCost(t)||paused||ended;
        $('specialize').textContent=t?`控场专精 ◈ ${E.upgradeCost(t)}`:'控场专精';
        $('branch-hint').hidden=!t||t.level>=3;
        $('branch-hint').textContent=t&&t.level<3?(t.level===1?'升级：'+upgradeDetails(t):'强攻：'+upgradeDetails(t)+'\n控场：'+upgradeDetails(t,'reach')):'';
        $('sell').hidden=!t;
        $('sell').disabled=!t||state.state!=='ready'||paused;
        if(t&&t.level===3)$('selection-text').textContent+=(t.branch==='reach'?(' · 控场：长射程 / '+(t.type==='magic'?'强减速':t.type==='cannon'?'大范围':'伤害低于强攻')):' · 强攻：高伤害 / 短射程');
        $('next-wave').disabled=state.state!=='ready'||paused;
        $('next-wave').textContent=state.state==='running'?`第 ${state.wave} 波 · 防守中`:(ended?'战斗结束':`第 ${state.wave+1} 波 · 开始防守 →`);
        $('wave-hint').textContent=state.state==='running'?`剩余 ${state.queue.length+state.enemies.length} 个敌人`:state.wave===E.WAVES_PER_LEVEL-1?'最终波：首领即将出现':'备战：可出售换阵 · 再决定迎敌';
        $('pause').disabled=ended;
        $('pause').textContent=paused?'继续':'暂停';
        $('pause').setAttribute('aria-pressed',paused);
        $('speed').textContent=speed+'×';
        $('speed').setAttribute('aria-label',`当前${speed}倍速，切换到${speed===1?2:1}倍速`);
        $('overlay').hidden=!paused&&!ended;
        $('overlay').dataset.outcome=ended?state.state:'paused';
        if(paused||ended) {
            $('result-icon').textContent=ended?(state.state==='lost'?'♜':'★'.repeat(E.rating(state))+'☆'.repeat(3-E.rating(state))):'Ⅱ';
            $('result-title').textContent=paused?'林地暂时宁静':state.state==='won'?'全部关卡通关！':state.state==='cleared'?`第 ${state.level} 关守卫成功！`:'防线失守';
            $('result-text').textContent=paused?'准备好后，继续守护翡翠林地。':state.state==='won'?`你守住了全部 ${E.LEVEL_COUNT} 关！本关剩余 ${state.health} 点生命。`:state.state==='cleared'?`已守住本关 ${E.WAVES_PER_LEVEL} 波，剩余 ${state.health} 点生命。下一关更换战术与战场；生命、金币和建筑重置。`:`第 ${state.level} 关 · 守到了第 ${state.wave} 波。${state.pilot?'':'试试在弯道集中火力，再搭配魔法塔减速。'}`;
            $('result-action').textContent=paused?'继续守卫':state.state==='cleared'?`进入第 ${state.level+1} 关 →`:state.state==='won'?'从第 1 关再挑战':'重试本关';
        }
    }
    function togglePause() {
        if(['cleared','won','lost'].includes(state.state))return;
        paused=!paused;
        accumulator=0;
        sync();
    }
    function restart(level=state.level) {
        state=E.create(level);
        paused=false;
        selectedSlot=-1;
        wasState='ready';
        drawTerrain();
        accumulator=0;
        announce(`第 ${state.level} 关已准备好。每关 ${E.WAVES_PER_LEVEL} 波，初始 300 金币，选择空地建造。`);
        saveCheckpoint();
        sync();
    }
    document.querySelectorAll('[data-tower]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.tower)));
    $('upgrade').addEventListener('click',()=>purchaseUpgrade('power'));
    $('specialize').addEventListener('click',()=>purchaseUpgrade('reach'));
    $('sell').addEventListener('click',()=>{if(!paused&&E.sell(state,selectedSlot)){feedback?.play('undo');announce('已回收 70% 投入金币，可重新布阵。');selectedSlot=-1;saveCheckpoint();sync();}});
    $('next-wave').addEventListener('click',()=> {
        if(!paused&&E.startWave(state)) {
            feedback?.play('tap');
            announce(`第 ${state.level} 关 · 第 ${state.wave} 波来袭！战斗中也可以建造和升级。`);
            if(canSaveCheckpoint())showCheckpointNote(checkpointCurrent?'战斗中 · 本波结束后保存，离开将从本波前重打':writeIssue);
            sync();
        }
    });
    $('pause').addEventListener('click',togglePause);
    $('speed').addEventListener('click',()=> {
        speed=speed===1?2:1;
        sync();
    });
    $('restart').addEventListener('click',()=> {
        if(state.wave===0&&!state.towers.some(Boolean)||window.confirm('重试本关会清除本关进度，确定吗？'))restart();
    });
    $('result-action').addEventListener('click',()=> {
        if(paused)togglePause();
        else if(state.state==='cleared')restart(state.level+1);
        else if(state.state==='won')restart(1);
        else if(state.state==='lost')restart();
    });
    document.addEventListener('visibilitychange',()=> {
        if(document.hidden&&!paused&&state.state==='running')togglePause();
        last=0;
        accumulator=0;
    });
    window.addEventListener('blur',()=> {
        if(!paused&&state.state==='running')togglePause();
    });
    document.addEventListener('keydown',e=> {
        if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
        const k=e.key.toLowerCase();
        if(['1','2','3'].includes(k))select(['arrow','magic','cannon'][Number(k)-1]);
        else if(k==='p')togglePause();
        else if(k==='u')$('upgrade').click();
        else if(k==='n')$('next-wave').click();
        else if(k==='f')document.querySelector('[data-game-fullscreen]').click();
    });
    let syncElapsed=0;
    function frame(now) {
        const elapsed=last?Math.min(.1,(now-last)/1000):0;
        last=now;
        if(!paused) {
            accumulator+=elapsed*speed;
            while(accumulator>=1/60) {
                E.tick(state,1/60);
                accumulator-=1/60;
            }
        }
        if(state.state!==wasState) {
            recordStars();
            if(['cleared','won','lost'].includes(state.state))feedback?.play(state.state==='lost'?'error':'win');
            if(state.state==='ready'&&state.wave>0)announce(`第 ${state.wave} 波守住了！获得补给金币，准备好了再开始下一波。`);
            if(state.state==='cleared') {
                const report=state.roundReport;
                const detail=pilotSettlement(report,leakBreakdown(report));
                announce(`第 ${state.level} 关的 ${E.WAVES_PER_LEVEL} 波已完成，可以进入下一关。`+detail);
            }
            if(state.state==='won')announce(`守卫成功！全部 ${E.LEVEL_COUNT} 关已完成。`);
            if(state.state==='lost')announce('防线失守。可重试当前关卡。');
            wasState=state.state;
            saveCheckpoint();
            sync();
        }
        syncElapsed+=elapsed;
        if(syncElapsed>.15) {
            sync();
            syncElapsed=0;
        }
        draw();
        requestAnimationFrame(frame);
    }
    drawTerrain();
    if(legacyCheckpoint)announce('塔防已更新为六波短关，保留你的关卡编号，从本关重新布阵。旧版十五波存档不会套用到新规则。');
    else if(restoredCheckpoint)announce(`已恢复第 ${state.level} 关的备战点。已守住 ${state.wave} 波，金币与塔楼保留；未结束的波次需要重打。`);
    if(checkpointCurrent)showCheckpointNote(savedNote);else saveCheckpoint();
    sync();
    requestAnimationFrame(frame);
})();
