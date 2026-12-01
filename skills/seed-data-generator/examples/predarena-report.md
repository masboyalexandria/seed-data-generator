# Seed data — PredArena prediction-market schema (derived from app/src/lib/types.ts DTOs) (seed 42)

Generated 200 traders · 50 markets · 1000 trades · 300 positions → `examples/predarena-seed/seed.json` + `examples/predarena-seed/seed.sql`
SHA-256 of seed.json: `61e6823cbca366f72eb755778e173bf251d64b64aeda453dca32573945dbf75f` — rerun with the same seed and the hash must match (byte-stable, no wall-clock anywhere).

## Verification (46 checks, 0 failed)

| Check | Result | Detail |
|---|---|---|
| traders: row count | PASS | 200/200 rows |
| traders.pubkey: unique | PASS | 200 non-null, 200 distinct |
| traders.pubkey: not null | PASS | 0 nulls |
| traders.username: unique | PASS | 200 non-null, 200 distinct |
| traders.username: not null | PASS | 0 nulls |
| traders.email: unique | PASS | 173 non-null, 173 distinct |
| traders.joinedTs: not null | PASS | 0 nulls |
| markets: row count | PASS | 50/50 rows |
| markets.pda: unique | PASS | 50 non-null, 50 distinct |
| markets.pda: not null | PASS | 0 nulls |
| markets.name: not null | PASS | 0 nulls |
| markets.price: range [0.01, 0.99] | PASS | all in range |
| markets.price: not null | PASS | 0 nulls |
| markets.status: enum domain | PASS | all in {live, expired, resolved} |
| markets.status: not null | PASS | 0 nulls |
| markets.winner: enum domain | PASS | all in {yes, no} |
| markets.liquidityUsdc: range [10, 50000] | PASS | all in range |
| markets.shares: range [0, 100000] | PASS | all in range |
| markets.shares: not null | PASS | 0 nulls |
| markets.seedBps: range [0, 9900] | PASS | all in range |
| markets.seedBps: not null | PASS | 0 nulls |
| markets.startTs: not null | PASS | 0 nulls |
| trades: row count | PASS | 1000/1000 rows |
| trades.signature: unique | PASS | 1000 non-null, 1000 distinct |
| trades.signature: not null | PASS | 0 nulls |
| trades.marketPda: not null | PASS | 0 nulls |
| trades.marketPda: FK → markets | PASS | 0 orphans |
| trades.trader: not null | PASS | 0 nulls |
| trades.trader: FK → traders | PASS | 0 orphans |
| trades.side: enum domain | PASS | all in {yes, no} |
| trades.side: not null | PASS | 0 nulls |
| trades.price: range [0.01, 0.99] | PASS | all in range |
| trades.price: not null | PASS | 0 nulls |
| trades.usdc: range [0.5, 5000] | PASS | all in range |
| trades.usdc: not null | PASS | 0 nulls |
| trades.ts: not null | PASS | 0 nulls |
| positions: row count | PASS | 300/300 rows |
| positions.marketPda: not null | PASS | 0 nulls |
| positions.marketPda: FK → markets | PASS | 0 orphans |
| positions.trader: not null | PASS | 0 nulls |
| positions.trader: FK → traders | PASS | 0 orphans |
| positions.yes: range [0, 10000] | PASS | all in range |
| positions.yes: not null | PASS | 0 nulls |
| positions.no: range [0, 10000] | PASS | all in range |
| positions.no: not null | PASS | 0 nulls |
| positions: composite unique (marketPda+trader) | PASS | 300 rows, 300 distinct keys |

## Sample rows

**traders** (first of 200): `{"pubkey":"bTrfBXGdsUFtkJCWgc1Uq3b2G4BnX2BqVoKT33ZbFeDJ","username":"tide_willow55","email":"hiro.osei0@example.com","joinedTs":1762191631}`

**markets** (first of 50): `{"pda":"W358dMA8eMr7GzJqTvgqYwN1q6P4yFWEFLcUA7y8K5pM","name":"onyx tide xenon","price":0.8425,"status":"resolved","winner":"yes","liquidityUsdc":11539.81,"shares":85222.59,"seedBps":6959,"startTs":1761361869}`

**trades** (first of 1000): `{"signature":"TJSRRxaLLKLKpFqGbNKwAZKUoCBkUoVbebU1yjtwj2LxJdePBqJC486GHbfAwkEZobgPNJiasdZppWB89FMkwkUx","marketPda":"firYnfgqXV1MZq1BiBPwgJBhWAsfhV3xMrpo8CP9VTnb","trader":"RQeM8Lf9nwAFZZdnq8zN4dSUx98WKd5tWCoxY17LCSZu","side":"yes","price":0.9653,"usdc":4056.12,"ts":1762119581}`

**positions** (first of 300): `{"marketPda":"firYnfgqXV1MZq1BiBPwgJBhWAsfhV3xMrpo8CP9VTnb","trader":"VEZHRjM4ics52rusjfTn4NqB6TsTb31nHt1EMx2rTRtK","yes":8376.41,"no":90.56}`

## Honest limits

Data is realistic-shaped but synthetic: names from a fixed list, emails on the reserved example.com domain, pubkeys/signatures are random base58 (not valid keypairs). Distributions are uniform or schema-weighted, not fitted to your production data. Constraints enforced are the ones declared in the schema — undeclared business rules are not checked. Never seed a production database with generated data.

