(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const number = (value, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : "—";
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  // ---------- Canvas helpers ----------
  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(300, rect.width);
    const height = Number(canvas.getAttribute("height")) || 250;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawAxes(ctx, w, h, plot, xMax, yMax, xLabel, yLabel) {
    ctx.clearRect(0, 0, w, h);
    ctx.font = "11px Arial";
    ctx.fillStyle = "#8192a7";
    ctx.strokeStyle = "rgba(148,163,184,.18)";
    ctx.lineWidth = 1;
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const y = plot.y + plot.h - (i / ticks) * plot.h;
      ctx.beginPath(); ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.w, y); ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(number(yMax * i / ticks, 2), plot.x - 8, y + 4);
      const x = plot.x + (i / ticks) * plot.w;
      ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.h); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText(number(xMax * i / ticks, 1), x, plot.y + plot.h + 17);
    }
    ctx.fillStyle = "#9eacbd";
    ctx.textAlign = "center";
    ctx.fillText(xLabel, plot.x + plot.w / 2, h - 5);
    ctx.save(); ctx.translate(13, plot.y + plot.h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();
  }

  function drawDistribution(canvas, samples, densityFn, xMax, bins, color) {
    const { ctx, width: w, height: h } = setupCanvas(canvas);
    const plot = { x: 43, y: 12, w: w - 57, h: h - 43 };
    const counts = Array(bins).fill(0);
    samples.forEach(v => { if (v >= 0 && v < xMax) counts[Math.min(bins - 1, Math.floor(v / xMax * bins))]++; });
    const bw = xMax / bins;
    const density = counts.map(c => c / (samples.length * bw));
    const maxDensity = Math.max(...density, ...Array.from({length:101},(_,i)=>densityFn(xMax*i/100))) * 1.16 || 1;
    drawAxes(ctx, w, h, plot, xMax, maxDensity, "Time", "Density");
    const barW = plot.w / bins;
    ctx.fillStyle = color;
    density.forEach((v,i) => {
      const bh = (v / maxDensity) * plot.h;
      ctx.fillRect(plot.x + i * barW + 1, plot.y + plot.h - bh, Math.max(1, barW - 2), bh);
    });
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const x = xMax * i / 160;
      const y = densityFn(x);
      const px = plot.x + (x / xMax) * plot.w;
      const py = plot.y + plot.h - (y / maxDensity) * plot.h;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "#f1bd72"; ctx.lineWidth = 2.4; ctx.stroke();
  }

  // ---------- Exercise 1: Poisson process ----------
  function simulatePoisson() {
    const lambda = Number($("lambdaInput").value);
    const horizon = Number($("horizonInput").value);
    const runs = Math.floor(Number($("runsInput").value));
    if (!(lambda > 0) || !(horizon > 0) || !(runs >= 100)) {
      alert("Enter a positive rate and horizon, and at least 100 simulations.");
      return;
    }
    const interarrivals = [];
    const firstArrivals = [];
    const thirdArrivals = [];
    let totalArrivals = 0;

    for (let r = 0; r < runs; r++) {
      let t = 0;
      const waits = [];
      while (true) {
        const u = Math.max(Number.EPSILON, Math.random());
        const x = -Math.log(u) / lambda;
        t += x;
        if (t > horizon) break;
        waits.push(x);
        interarrivals.push(x);
        totalArrivals++;
        if (waits.length === 1) firstArrivals.push(t);
        if (waits.length === 3) thirdArrivals.push(t);
      }
      // Record T1 and T3 even when they occur beyond the observation horizon.
      if (waits.length < 1) {
        let t1 = -Math.log(Math.max(Number.EPSILON, Math.random())) / lambda;
        firstArrivals.push(t1);
      }
      if (waits.length < 3) {
        let t3 = t;
        for (let j = waits.length; j < 3; j++) t3 += -Math.log(Math.max(Number.EPSILON, Math.random())) / lambda;
        thirdArrivals.push(t3);
      }
    }

    // To avoid censoring the waiting-time distributions at the horizon, regenerate
    // complete independent waiting-time samples for every run.
    const completeInter = [];
    const completeT1 = [];
    const completeT3 = [];
    for (let r = 0; r < runs; r++) {
      let sum = 0;
      for (let j = 0; j < 3; j++) {
        const x = -Math.log(Math.max(Number.EPSILON, Math.random())) / lambda;
        completeInter.push(x);
        sum += x;
        if (j === 0) completeT1.push(sum);
        if (j === 2) completeT3.push(sum);
      }
    }

    const mean = a => a.reduce((s,v)=>s+v,0)/a.length;
    $("arrivalCount").textContent = totalArrivals.toLocaleString();
    $("empInterMean").textContent = number(mean(completeInter));
    $("empT1Mean").textContent = number(mean(completeT1));
    $("empT3Mean").textContent = number(mean(completeT3));
    const interMax = Math.max(4 / lambda, ...completeInter) * 0.96;
    const t3Max = Math.max(8 / lambda, ...completeT3) * 0.96;
    drawDistribution($("interChart"), completeInter, x => lambda * Math.exp(-lambda*x), interMax, 24, "rgba(82,199,187,.52)");
    drawDistribution($("arrivalChart"), completeT3, x => lambda**3 * x**2 * Math.exp(-lambda*x) / 2, t3Max, 24, "rgba(82,199,187,.52)");
  }

  // ---------- Exercise 2: regression ----------
  const presets = {
    parabola: [[-4,17],[-3,10],[-2,5],[-1,2],[0,1],[1,2],[2,5],[3,10],[4,17]],
    linear: [[0,2.1],[1,4.0],[2,5.8],[3,8.2],[4,9.7],[5,12.2],[6,13.8],[7,16.1],[8,18.2]],
    custom: null
  };

  function parseData() {
    const lines = $("datasetInput").value.trim().split(/\n+/);
    const points = [];
    for (const line of lines) {
      const parts = line.trim().split(/[,\s;]+/).filter(Boolean);
      if (parts.length !== 2) continue;
      const x = Number(parts[0]), y = Number(parts[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) points.push({x,y});
    }
    return points;
  }

  function solve3(matrix, vector) {
    const a = matrix.map((row,i)=>[...row,vector[i]]);
    for (let col=0; col<3; col++) {
      let pivot=col;
      for(let r=col+1;r<3;r++) if(Math.abs(a[r][col])>Math.abs(a[pivot][col])) pivot=r;
      if(Math.abs(a[pivot][col])<1e-12) throw new Error("The quadratic model cannot be fitted: use at least three distinct x-values.");
      [a[col],a[pivot]]=[a[pivot],a[col]];
      const div=a[col][col];
      for(let j=col;j<4;j++) a[col][j]/=div;
      for(let r=0;r<3;r++) if(r!==col) {
        const factor=a[r][col];
        for(let j=col;j<4;j++) a[r][j]-=factor*a[col][j];
      }
    }
    return a.map(row=>row[3]);
  }

  function regression(points) {
    const n=points.length;
    const meanX=points.reduce((s,p)=>s+p.x,0)/n;
    const meanY=points.reduce((s,p)=>s+p.y,0)/n;
    const sxx=points.reduce((s,p)=>s+(p.x-meanX)**2,0);
    const syy=points.reduce((s,p)=>s+(p.y-meanY)**2,0);
    const sxy=points.reduce((s,p)=>s+(p.x-meanX)*(p.y-meanY),0);
    if(sxx<1e-12 || syy<1e-12) throw new Error("The dataset must contain variation in both x and y.");
    const b=sxy/sxx, a=meanY-b*meanX;
    const linearPred=p=>a+b*p.x;
    const linearSSE=points.reduce((s,p)=>s+(p.y-linearPred(p))**2,0);
    const linearR2=1-linearSSE/syy;

    const sums = k => points.reduce((s,p)=>s+p.x**k,0);
    const matrix = [
      [n, sums(1), sums(2)],
      [sums(1), sums(2), sums(3)],
      [sums(2), sums(3), sums(4)]
    ];
    const vector = [
      points.reduce((s,p)=>s+p.y,0),
      points.reduce((s,p)=>s+p.x*p.y,0),
      points.reduce((s,p)=>s+p.x*p.x*p.y,0)
    ];
    const [qa,qb,qc]=solve3(matrix,vector);
    const quadPred=p=>qa+qb*p.x+qc*p.x*p.x;
    const quadSSE=points.reduce((s,p)=>s+(p.y-quadPred(p))**2,0);
    const quadR2=1-quadSSE/syy;
    const r=sxy/Math.sqrt(sxx*syy);
    return {a,b,qa,qb,qc,linearSSE,quadSSE,linearR2,quadR2,r,linearPred,quadPred};
  }

  function equationLinear(a,b) {
    return `ŷ = ${number(a,3)} ${b<0?"−":"+"} ${number(Math.abs(b),3)}x`;
  }
  function equationQuadratic(a,b,c) {
    return `ŷ = ${number(a,3)} ${b<0?"−":"+"} ${number(Math.abs(b),3)}x ${c<0?"−":"+"} ${number(Math.abs(c),3)}x²`;
  }

  function drawRegression(points, model) {
    const canvas=$("regressionChart");
    const {ctx,width:w,height:h}=setupCanvas(canvas);
    const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
    const minX=Math.min(...xs), maxX=Math.max(...xs), rangeX=(maxX-minX)||1;
    const x0=minX-rangeX*.12, x1=maxX+rangeX*.12;
    const candidates=[...ys];
    for(let i=0;i<=100;i++){const x=x0+(x1-x0)*i/100;candidates.push(model.linearPred({x}),model.quadPred({x}));}
    let y0=Math.min(...candidates), y1=Math.max(...candidates);
    const pad=(y1-y0||1)*.12; y0-=pad; y1+=pad;
    const plot={x:49,y:12,w:w-64,h:h-48};
    ctx.clearRect(0,0,w,h);
    ctx.font="11px Arial"; ctx.fillStyle="#8192a7"; ctx.strokeStyle="rgba(148,163,184,.18)";
    for(let i=0;i<=4;i++){
      const y=plot.y+plot.h-i*plot.h/4;
      ctx.beginPath();ctx.moveTo(plot.x,y);ctx.lineTo(plot.x+plot.w,y);ctx.stroke();
      ctx.textAlign="right";ctx.fillText(number(y0+(y1-y0)*i/4,1),plot.x-8,y+4);
      const x=plot.x+i*plot.w/4;
      ctx.beginPath();ctx.moveTo(x,plot.y);ctx.lineTo(x,plot.y+plot.h);ctx.stroke();
      ctx.textAlign="center";ctx.fillText(number(x0+(x1-x0)*i/4,1),x,plot.y+plot.h+17);
    }
    const px=x=>plot.x+(x-x0)/(x1-x0)*plot.w;
    const py=y=>plot.y+plot.h-(y-y0)/(y1-y0)*plot.h;
    ctx.save();ctx.beginPath();ctx.rect(plot.x,plot.y,plot.w,plot.h);ctx.clip();
    ctx.beginPath();
    for(let i=0;i<=150;i++){const x=x0+(x1-x0)*i/150;const y=model.linearPred({x});if(i===0)ctx.moveTo(px(x),py(y));else ctx.lineTo(px(x),py(y));}
    ctx.strokeStyle="#f1bd72";ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();
    for(let i=0;i<=150;i++){const x=x0+(x1-x0)*i/150;const y=model.quadPred({x});if(i===0)ctx.moveTo(px(x),py(y));else ctx.lineTo(px(x),py(y));}
    ctx.strokeStyle="#63d8c6";ctx.lineWidth=2.5;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);
    points.forEach(p=>{ctx.beginPath();ctx.arc(px(p.x),py(p.y),4,0,Math.PI*2);ctx.fillStyle="#e9b86d";ctx.fill();ctx.strokeStyle="#172637";ctx.lineWidth=1;ctx.stroke();});
    ctx.restore();
    ctx.fillStyle="#9eacbd";ctx.textAlign="center";ctx.fillText("x",plot.x+plot.w/2,h-5);
    ctx.save();ctx.translate(13,plot.y+plot.h/2);ctx.rotate(-Math.PI/2);ctx.fillText("y",0,0);ctx.restore();
  }

  function fitModels() {
    const points=parseData();
    if(points.length<3){$("regressionMessage").textContent="Please enter at least three valid x,y pairs."; $("regressionMessage").classList.add("error"); return;}
    try {
      const m=regression(points);
      $("linearEquation").textContent=equationLinear(m.a,m.b);
      $("quadraticEquation").textContent=equationQuadratic(m.qa,m.qb,m.qc);
      $("linearR2").textContent=number(m.linearR2,4);
      $("pearsonR2").textContent=number(m.r*m.r,4);
      $("linearSSE").textContent=number(m.linearSSE,4);
      $("quadraticR2").textContent=number(m.quadR2,4);
      $("quadraticSSE").textContent=number(m.quadSSE,4);
      $("r2Improvement").textContent=number(m.quadR2-m.linearR2,4);
      $("pearsonR").textContent=number(m.r,4);
      $("correlationComment").textContent=`The squared Pearson correlation is ${number(m.r*m.r,4)}. It matches the linear R², but the quadratic model can explain additional curvature.`;
      const extra=m.quadR2-m.linearR2;
      $("regressionMessage").textContent=extra>1e-6
        ? `The quadratic model improves the fit for this dataset (R² increases by ${number(extra,4)}). This illustrates why R² for a curved model need not equal Pearson's r².`
        : `The quadratic term adds little or no explanatory power for this dataset. The two R² values are therefore very close.`;
      $("regressionMessage").classList.remove("error");
      drawRegression(points,m);
    } catch(err) {
      $("regressionMessage").textContent=err.message;
      $("regressionMessage").classList.add("error");
    }
  }

  $("simulatePoisson").addEventListener("click",simulatePoisson);
  $("fitModels").addEventListener("click",fitModels);
  $("datasetPreset").addEventListener("change",e=>{
    const key=e.target.value;
    if(presets[key]) $("datasetInput").value=presets[key].map(p=>p.join(", ")).join("\n");
    if(key==="custom") $("datasetInput").value="";
    fitModels();
  });
  window.addEventListener("resize",()=>{ simulatePoisson(); fitModels(); });
  simulatePoisson();
  fitModels();
})();