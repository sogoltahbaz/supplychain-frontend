# supplychain-frontend

This repository contains the **frontend implementation** of a decentralized supply chain management system developed as part of a bachelor's thesis project.

## Overview
The frontend provides a user-friendly interface for interacting with the decentralized system and enables users to:
- Connect their Ethereum wallet
- Register and track products on the blockchain
- Upload and view product-related documents via IPFS
- View product history and supply chain traceability
- Interact with off-chain services for temporary and non-critical data

## Architecture
The frontend is designed based on a **hybrid architecture** and communicates with:
- **Blockchain Layer (Ethereum / Sepolia):** for immutable and critical data via smart contracts
- **Decentralized Storage (IPFS):** for storing and retrieving product documents
- **Off-chain Layer (Node.js):** for interactive and temporary data

## Technologies Used
- React
- Ethers.js
- Ethereum (Sepolia Test Network)
- IPFS

## Note
This repository only includes the **frontend (user layer)** of the system.  
Smart contracts and backend services are maintained separately.
