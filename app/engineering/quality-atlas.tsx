"use client";
import { useState } from "react";
import styles from "./showcase.module.css";
const nodes=[
 {name:"TradeBot",boundary:"Release integrity",checks:["Exact revision review","Event identity","Execution authority"],status:"Historical documentation located; reproduction pending"},
 {name:"Sentinel",boundary:"Research integrity",checks:["As-of data boundaries","Historical replay","Shadow observation"],status:"Evidence audit pending"},
 {name:"Control Tower",boundary:"Agent governance",checks:["Approval boundaries","Handoff integrity","Execution traceability"],status:"Evidence audit pending"}
];
export default function QualityAtlas(){
 const [active,setActive]=useState(0);
 const node=nodes[active];
 return <section aria-label="Interactive quality architecture" className={styles.panel}>
 <p>Conceptual verification map — not a runtime dependency graph.</p>
 <div className={styles.atlasRoot}>Quality architecture</div>
 <div className={styles.atlasNodes}>{nodes.map((n,i)=><button type="button" key={n.name} aria-pressed={active===i} onClick={()=>setActive(i)}><strong>{n.name}</strong><span>{n.boundary}</span></button>)}</div>
 <div className={styles.atlasRoot}>Evidence and verification</div>
 <div aria-live="polite"><h3>{node.name}: {node.boundary}</h3><ul>{node.checks.map(c=><li key={c}>{c}</li>)}</ul><p>{node.status}</p></div>
 </section>;
}
