# 🛒 ShopFlow — Full-Stack E-Commerce Platform

> Production-grade e-commerce platform with Angular/TypeScript frontend, Node.js/Express REST API, Stripe payments, NgRx state management, Redis caching, and real-time WebSocket inventory updates.

![Angular](https://img.shields.io/badge/Angular_17-DD0031?style=flat-square&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=flat-square&logo=stripe&logoColor=white)

## Architecture

Angular 17 Frontend
├── NgRx Store (cart state)
├── Reactive Forms (checkout)
├── Route Guards (auth + admin)
├── HttpClient + JWT interceptor
└── WebSocket (inventory)
↕
Node.js/Express Backend
├── JWT auth + refresh tokens
├── Role-based access control
├── Redis caching (~40% DB load reduction)
├── Optimistic locking (prevent oversell)
├── Stripe payment intents
└── WebSocket inventory push
↕
PostgreSQL (6 tables, compound indexes)

## Key Features

| Feature            | Implementation                          |
| ------------------ | --------------------------------------- |
| NgRx cart state    | Actions, reducers, memoized selectors   |
| JWT refresh tokens | 15min access + 7-day refresh rotation   |
| Redis caching      | Product catalog, ~40% DB load reduction |
| Optimistic locking | version column prevents oversell        |
| Stripe             | Payment intents API                     |
| WebSocket          | Real-time stock updates                 |
| 30 tests           | Auth, cart, orders, products            |
| Cypress E2E        | Catalog, cart, checkout, admin          |

## TEST SCREENSHOTS

<img width="1920" height="1080" alt="Screenshot 2026-04-26 151913" src="https://github.com/user-attachments/assets/acee5ab7-f9f2-4596-82c6-5c71718dc889" />
<img width="1920" height="1080" alt="Screenshot 2026-04-26 152040" src="https://github.com/user-attachments/assets/1bfd2185-7ede-44d3-b2ed-18cc8b0eaccb" />


## Quickstart

```bash
cd backend && npm install && npm run dev
cd frontend && npm install && ng serve
cd backend && npm test
```

## Tech Stack

`Angular 17` · `TypeScript` · `NgRx` · `Node.js` · `Express` · `PostgreSQL` · `Redis` · `Stripe` · `WebSocket` · `JWT` · `Jest` · `Cypress` · `Docker`
