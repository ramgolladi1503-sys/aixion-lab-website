# Engineering showcase — frozen scope
Status: development only. No production deployment or merge authorized by this checkpoint.
## Deliverables
- /engineering: three case studies (TradeBot, Sentinel, Control Tower).
- Clickable architecture atlas; four explicitly illustrative failure scenarios.
- Evidence vault with sanitized artifacts, provenance, exact revision and verification status.
- Android/Windows verification section; one 90-second real failure recording.
- Navigation integration only after preview and regression review.
## Evidence rules
Separate design intent, documented historical results, independently reproduced results and live verification. Never infer production readiness from offline tests. Private source paths, credentials, strategy parameters and raw market data must not enter this public repository.
## Acceptance
Run typecheck, production build, route smoke tests, keyboard and mobile checks, accessibility checks and existing visual regression suite. Inspect static export route ownership and sitemap behavior. Compare existing homepage before/after. No new backend or dependencies.
## Checkpoint
Initial route and scoped CSS committed. TradeBot source search located exact-revision review and offline negative-control documentation; underlying tests not rerun. Sentinel and Control Tower search returned no matches for initial queries; evidence remains pending. Next: inspect source documents, sanitize, then implement graph and real reproducible demonstrations. Do not treat search excerpts as certification.
