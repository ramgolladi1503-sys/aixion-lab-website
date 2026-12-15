"use client";
import { useState } from "react";
import styles from "./showcase.module.css";

const scenarios = [
 {id:"stock",name:"Inventory integrity",input:"Stock 5; order 6"},
 {id:"sha",name:"Commit identity",input:"Certified revision A; candidate B"},
 {id:"feed",name:"Feed freshness",input:"Quote age 2000 ms; illustrative limit 1000 ms"},
 {id:"auth",name:"Execution authority",input:"Permission false; execution requested"}
] as const;
type Scenario = typeof scenarios[number]["id"];
function simulate(id: Scenario, guarded: boolean) {
 switch(id) {
 case "stock": {const stock=5,order=6; const blocked=guarded && order>stock;return {blocked,output:"Remaining stock: "+(blocked?stock:stock-order)};}
 case "sha": {const certified:string="A",candidate:string="B";const blocked=guarded&&certified!==candidate;return {blocked,output:blocked?"Release denied":"Release permitted"};}
 case "feed": {const blocked=guarded&&2000>1000;return {blocked,output:blocked?"Decision suppressed":"Decision emitted"};}
 case "auth": {const authorized=false;const blocked=guarded&&!authorized;return {blocked,output:blocked?"Execution denied":"Simulated execution permitted"};}
 }
}
export default function FailureLab(){
 const [id,setId]=useState<Scenario>("stock");
 const [guarded,setGuarded]=useState(true);
 const [result,setResult]=useState<ReturnType<typeof simulate>|null>(null);
 return <div className={styles.panel}>
 <p>Local deterministic simulation. No network, broker, deployment or real order actions.</p>
 <label>Failure scenario <select value={id} onChange={e=>{setId(e.target.value as Scenario);setResult(null);}}>{scenarios.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <p>{scenarios.find(s=>s.id===id)?.input}</p>
 <label><input type="checkbox" checked={guarded} onChange={e=>{setGuarded(e.target.checked);setResult(null);}}/> Enable guardrail</label>
 <p><button type="button" onClick={()=>setResult(simulate(id,guarded))}>Run simulation</button></p>
 <div role="status">{result&&<><strong>{result.blocked?"Blocked":"Guardrail bypassed"}</strong><p>{result.output}</p></>}</div>
 </div>;
}
