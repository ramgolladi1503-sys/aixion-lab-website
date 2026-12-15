import type { Metadata } from "next";
import styles from "./showcase.module.css";
import FailureLab from "./failure-lab";
import QualityAtlas from "./quality-atlas";

export const metadata: Metadata = { title: "Engineering", description: "Quality architecture, failure demonstrations and engineering evidence.", robots: { index: false, follow: false } };

const cases = [
  { name: "TradeBot", scope: "Financial system verification", detail: "Release gates, asynchronous feeds and execution boundaries." },
  { name: "Sentinel", scope: "Research integrity", detail: "Historical replay, shadow observation and leakage prevention." },
  { name: "Control Tower", scope: "Governed agent workflows", detail: "Approval boundaries, handoffs and execution traceability." },
];

export default function EngineeringPage() {
  return <section className={styles.showcase}>
    <p className={styles.eyebrow}>AIXION LAB / ENGINEERING / PREVIEW</p>
    <h1>Built to withstand failure.</h1>
    <p>Explore the quality architecture behind applied engineering systems. This preview describes intended case-study scope; evidence verification is pending.</p>
    <h2>Quality architecture</h2>
    <QualityAtlas />
    <div className={styles.grid}>{cases.map(item => <details key={item.name} className={styles.panel}><summary>{item.name} — {item.scope}</summary><p>{item.detail}</p><p>Evidence status: pending audit.</p></details>)}</div>
    <h2>Failure lab</h2>
    <FailureLab />
    <p>Illustrative scenarios, not live system tests.</p>
    <div className={styles.grid}>{[
      ["Inventory integrity", "An order exceeds available stock.", "Reject the order without changing inventory."],
      ["Commit identity", "The release SHA differs from the certified SHA.", "Block release pending certification."],
      ["Feed freshness", "Market data exceeds its freshness threshold.", "Suppress decisions using stale data."],
      ["Execution authority", "An execution request lacks permission.", "Deny execution."]
    ].map(([name, failure, expected]) => <details key={name} className={styles.panel}><summary>{name}</summary><p>Injected failure: {failure}</p><p>Expected guardrail: {expected}</p><p>Actual test evidence: not yet attached.</p></details>)}</div>
    <h2>Evidence vault</h2><p>Sanitized, reproducible artifacts will be added after source and disclosure review.</p>
    <h2>Cross-platform verification</h2><p>Android instrumentation and Windows validation case studies are pending evidence collection.</p>
    <a href="/">Return to Aixion Lab</a>
  </section>;
}
