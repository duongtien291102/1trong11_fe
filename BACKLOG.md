# Technical Backlog (`1 Trong 11 Triệu`)

## Technical Debt
- [ ] Extract simulation logic → shared package `@game/simulation`
  - **Reason:** `apps/api/src/domain/mpTurnEngine.ts` replicates core monthly rules of `apps/web/src/entities/game-session/model/simulation.ts` to satisfy `depcruise` (`api-does-not-import-web`).
  - **Risk:** Rule drift if one side is updated without the other.
  - **Mitigation:** Parity test in `apps/api/test/multiplayer.test.ts` (run on every `npm test` / CI check).
  - **Estimated:** 1–2 days.
  - **Priority:** Medium (scheduled after MP-13 deploy).
