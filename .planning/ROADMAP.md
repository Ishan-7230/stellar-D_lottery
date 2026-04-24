# Roadmap: Stellar Draw

## Status Summary
- **Total Phases**: 5
- **Completed**: 0
- **Blocked**: 0
- **Next Phase**: Phase 1

## Phases

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | **Foundation** | Build core lottery contract. | CONTRACT-01, 02, 03 | Contract can accept tickets and track pool. |
| 2 | **Fairness** | Implement drawing logic. | CONTRACT-04, 05, 06 | Winner can be selected and paid out securely. |
| 3 | **Shell** | Create WebApp shell. | UI-01, 03, INT-02 | User can connect wallet and trigger purchase. |
| 4 | **HUD** | Live Dashboard. | UI-02, 04, 05, 06, INT-01 | Real-time pool and countdown are visible. |
| 5 | **Polish** | Final Refinement. | (All) | Flawless UI/UX on Stellar Testnet. |

## Phase Details

### Phase 1: Foundation
- **Goal**: Establish the basic Soroban contract for ticket sales.
- **Requirements**: CONTRACT-01, CONTRACT-02, CONTRACT-03.
- **Success Criteria**:
    1. Contract compiled to WASM.
    2. `buy_ticket` function works on Testnet.
    3. State correctly tracks participants and balance.

### Phase 2: Fairness
- **Goal**: Implement the Commit-Reveal drawing mechanism.
- **Requirements**: CONTRACT-04, CONTRACT-05, CONTRACT-06.
- **Success Criteria**:
    1. Admin can commit a hash.
    2. Admin can reveal the secret.
    3. Winner is determined by XOR of secret and ledger entropy.
    4. Prize is automatically sent to the winner.

### Phase 3: Shell (The WebApp)
- **Goal**: Create the React + Vite application shell with wallet support.
- **Requirements**: UI-01, UI-03, INT-02.
- **Success Criteria**:
    1. Vite app running locally.
    2. Freighter wallet connection established.
    3. "Buy Ticket" button triggers a transaction pop-up.

### Phase 4: HUD
- **Goal**: Build the real-time Heads-Up Display.
- **Requirements**: UI-02, UI-04, UI-05, UI-06, INT-01.
- **Success Criteria**:
    1. Prize pool updates in real-time.
    2. Countdown timer is accurate.
    3. Past winners are listed with links.

### Phase 5: Polish
- **Goal**: Final visual and functional polish.
- **Requirements**: All.
- **Success Criteria**:
    1. No bugs in the draw loop.
    2. "Flawless" glassmorphism UI.
    3. Smooth transitions and animations.

---
*Last updated: 2026-04-25*
