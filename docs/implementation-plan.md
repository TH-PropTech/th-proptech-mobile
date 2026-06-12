# TH PropTech Mobile Implementation Plan

## Goal

Build a customer-only React Native application that covers every public web
page and the complete rental journey described by the project requirements.

## Product Direction

- Purpose: let renters discover, inspect, book, deposit, sign, pay, and verify
  a rental from one mobile flow.
- Tone: Earthy Trust, calm, clear, and operational rather than decorative.
- Signature element: a persistent rental journey rail with blockchain proof at
  every completed milestone.
- UI system: local shadcn-style primitives composed with NativeWind.
- Constraint: every source and configuration file stays below 500 lines.

## Route Map

| Area         | Routes                                                    |
| ------------ | --------------------------------------------------------- |
| Auth         | Login, register, forgot password                          |
| Tabs         | Home, explore, rental journey, AI assistant, profile      |
| Discovery    | Property list, property detail, project detail, favorites |
| Experience   | VR tour, transparent process, consultation                |
| Transactions | Booking, deposit, contract, payment, blockchain proofs    |
| Account      | Notifications, KYC, personal information, security        |

## Architecture

- `app/`: thin Expo Router route adapters.
- `src/screens/`: screen composition and local interaction state.
- `src/features/`: reusable feature components grouped by user capability.
- `src/shared/ui/`: accessible shadcn-style React Native primitives.
- `src/domain/`: types, selectors, validation, and journey state.
- `src/data/`: mock repository matching the future API boundary.

## Verification

1. Domain tests for filtering, validation, and journey progression.
2. TypeScript strict mode with unchecked index access enabled.
3. Automated line-count guard for the 500-line rule.
4. Manual route and accessibility review.
