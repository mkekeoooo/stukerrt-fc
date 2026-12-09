"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function main() {
  const snapshot = path.resolve(process.argv[2] || path.join(__dirname, ".."));
  const output = path.resolve(process.argv[3] || path.join(__dirname, "browser-result.json"));
  const mode = process.argv[4] || "obs";
  const seconds = Number(process.argv[5] || 225);
  const html = fs.readFileSync(path.join(snapshot, "Stukerrt-FC-preview.html"), "utf8");
  const marker = "\n})();</script>";
  assert(html.includes(marker));
  // Observe the last frame actually painted by the game. The test only adds
  // a reader to its private scope. The clock and renderer run normally.
  const observed = html.replace(marker, () => `
window.readMatchFrame = () => {
  const canvas = document.getElementById("match-canvas");
  const scene = tvSurfaces.get(canvas)?.scene;
  return { phase:state.phase, fixture:state.id, time:SFC.seconds(state), mode:scene?.frame.mode,
    action:scene?.frame.index, camera:ui.mode, carrier:scene?.carrier, score:[state.home,state.away] };
};
` + marker);
  const browser = await chromium.launch({channel:process.env.SFC_CHROME_CHANNEL || "chrome", headless:true});
  try {
    const page = await browser.newPage({viewport:mode==="obs"?{width:480,height:360}:{width:1280,height:840},deviceScaleFactor:2});
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    page.on("crash", () => errors.push("renderer crash"));
    // Serve fixture bytes directly to the isolated browser. No external
    // service, running broadcaster or existing browser profile is involved.
    await page.route("https://sfc.test/**", route => route.fulfill({contentType:"text/html; charset=utf-8",body:observed}));
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      const samples = [], contacts = [], intervals = [], slowFrames = [], phases = new Set();
      let previousTime, previousMode, previousIndex, previousField, previousPhase, backward = 0, frames = 0;
      window.getTestResult = () => {
        function distribution(values) {
          const sorted = values.slice().sort((a,b)=>a-b);
          return Object.fromEntries([.5,.95,.99,1].map(q=>[q,Number((sorted[Math.max(0,Math.ceil(q*sorted.length)-1)]||0).toFixed(2))]));
        }
        return {frames,contacts:contacts.length,phases:[...phases],backward,
          costMs:distribution(samples),contactMs:distribution(contacts),intervalMs:distribution(intervals),
          framesOver100ms:intervals.filter(ms=>ms>100).length,slowFrames,
          heapMiB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),match:window.readMatchFrame()};
      };
      window.requestAnimationFrame = cb => raf(t => {
        const begin = performance.now(); cb(t); const cost = performance.now() - begin;
        const s = window.readMatchFrame?.(); if(!s)return;
        phases.add(s.phase);
        if(s.phase==="spill" && s.time>1) {
          samples.push(cost);
          if(previousTime!==undefined&&previousPhase==="spill"&&!document.hidden){
            const interval=t-previousTime;intervals.push(interval);
            if(interval>100&&slowFrames.length<20)slowFrames.push({at:+s.time.toFixed(2),action:s.action,mode:s.mode,
              previousMode,interval:+interval.toFixed(2),callbackCost:+cost.toFixed(2),previousCallbackCost:samples.at(-2)});
          }
          if(previousIndex!==s.action && previousMode==="pass")contacts.push(cost);
          if(previousField!==undefined && previousField-s.time>.02)backward++;
          frames++;
        }
        previousTime=t; previousField=s.time; previousIndex=s.action; previousMode=s.mode; previousPhase=s.phase;
      });
    });
    await page.goto("https://sfc.test/"+(mode==="obs"?"obs?overlay=Kamp":"studio"));
    if(mode==="tactics")await page.locator('[data-action="cam-tactics"]').click();
    await page.waitForFunction(()=>window.readMatchFrame?.()?.action!==undefined);
    const start = Date.now();
    for (;;) {
      await page.waitForTimeout(Math.min(10000, Math.max(50, start+seconds*1000-Date.now())));
      const result = await page.evaluate(()=>window.getTestResult());
      fs.writeFileSync(output,JSON.stringify({browser:browser.version(),mode,seconds:(Date.now()-start)/1000,errors,...result},null,2));
      assert.deepEqual(errors,[]);
      assert.equal(result.backward,0);
      if(Date.now()>=start+seconds*1000) {
        if(seconds>=220)assert.deepEqual(result.phases,["spill","pause","slutt"]);
        console.log(fs.readFileSync(output,"utf8"));break;
      }
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
