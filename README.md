# StellarDraw: Decentralized Lottery DApp

**StellarDraw** is a premium, fully decentralized, and provably fair lottery web application built on the **Stellar blockchain** using **Soroban Smart Contracts**.

It combines a secure, transparent backend with a breathtaking "Cipher Slate" glassmorphism UI to deliver a seamless and engaging user experience.

##  Project Overview

Traditional lotteries often lack transparency, leaving participants wondering if the drawing was truly fair. StellarDraw solves this by moving the entire lottery process—from ticket sales to winner selection—on-chain. 

Every ticket purchase is recorded immutably on the Stellar Testnet. The prize pool is pooled securely in a smart contract, and payouts are handled trustlessly, with 95% of the total pool automatically distributed to the winner.

###  Key Features

*   **Provable Fairness:** Governed by an immutable Soroban smart contract. No central authority can manipulate the results.
*   **Wallet Integration:** Seamlessly connects with the **Freighter Wallet**, allowing users to log in securely using only their keys. No email or signup is required.
*   **Instant Payouts:** Once a winner is selected, the smart contract immediately transfers the winnings directly to their wallet.
*   **Premium UI/UX:** Built with React and Vite, featuring a responsive, cyberpunk-inspired "Cipher Slate" aesthetic, animated cosmic backgrounds, and real-time dashboard statistics.
*   **Demo & Live Modes:** The frontend gracefully falls back to a simulated demo mode if the smart contract is not yet deployed, allowing for UI testing and visualization before hitting the network.

## Technical Architecture

The project is split into two main components:

1.  **Soroban Smart Contract (`/contract`)**:
    *   Written in **Rust**.
    *   Utilizes **Persistent Storage** for tracking ticket owners to prevent state bloat and unbounded vector vulnerabilities.
    *   Utilizes **Instance Storage** for lightweight configuration data like the `Admin` address and `TicketPrice`.
2.  **Frontend WebApp (`/src`)**:
    *   Built using **React** and **Vite** for blazing-fast Hot Module Replacement (HMR).
    *   Styled with pure **Vanilla CSS** leveraging complex CSS variables, animations, and backdrop filters for a high-end look without heavy UI libraries.
    *   Communicates with the blockchain via `@stellar/stellar-sdk` and the Freighter wallet extension.

## How to Run Locally

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18+ recommended)
*   [Freighter Wallet Extension](https://www.freighter.app/) installed in your browser.
*   (Optional) Rust and the Stellar CLI if you wish to deploy the contract yourself.

### 1. Start the Frontend
Install dependencies and run the Vite development server:
```bash
npm install
npm run dev
```
The application will be available at `http://localhost:5173`.

### 2. Connect Your Wallet
1. Open your Freighter extension and switch the network to **Testnet**.
2. Click **"Connect Wallet"** in the top right corner of the StellarDraw app.
3. Once connected, you can interact with the DApp.

*(Note: Until the contract is deployed and the `CONTRACT_ID` is set in `src/stellarService.js`, the app will run in Demo Mode, simulating transactions locally).*
