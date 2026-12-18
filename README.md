# Seed Data Generator: Schema In, Verified Data Out

![logo](logo.png)

Hand-written seeds break on the first duplicate email; unseeded faker breaks reproducibility. Seed Data Generator turns a JSON schema into JSON + SQL with unique keys, foreign keys and enums enforced — then verifies all 46 checks and prints a sha256. **Free, full source in this repo.**

Deterministic seed data from a JSON schema: tables, field types, unique keys, foreign keys, enums, ranges and null rates enforced by construction, then proved by an independent verification pass. Same schema, same seed: byte-identical output.

## Install

```sh
gh skill install masboyalexandria/seed-data-generator
npx skills add masboyalexandria/seed-data-generator
```

Or copy `skills/seed-data-generator/` into your agent's skills folder.

## Get it on Agensi (free)

**→ [Mas Boy's creator profile on Agensi](https://www.agensi.io/r/MASBOY?to=/creators/masboyalexandria)** — this skill is free on Agensi; the direct listing link replaces this line the moment it goes live.

Disclosure: links to Agensi on this page are affiliate links — if you sign up through them, Mas Boy may earn a commission on purchases for 6 months at no extra cost to you.

## Run it

```bash
node skills/seed-data-generator/scripts/seedgen.mjs schema.json --seed 42 --out seed-out
node skills/seed-data-generator/scripts/seedgen.mjs schema.json --seed 42 --out seed-out --json evidence.json
```

Node 22+, zero dependencies, no network, no wall-clock (timestamps anchor to a fixed reference date). Exit code 1 if any verification check fails. Output is `seed.json` plus `seed.sql` INSERTs that load into SQLite/Postgres as-is. Emails live on the reserved example.com domain; nothing generated can collide with a real user.

Field types: `id`, `uuid`, `pubkey`, `signature`, `int`, `float`, `bool`, `enum` (optionally weighted), `email`, `name`, `username`, `text`, `timestamp`, `fk`. Constraints: `unique`, `compositeUnique`, `nullable` + `nullRate`, `min`/`max`, enum `values`.

## What gets verified

| Check | Guarantee |
|---|---|
| Row counts | Exactly the schema's `count` per table |
| Unique keys | Distinct non-null values, counted independently after generation |
| Composite uniques | e.g. one position per (market, trader) pair |
| Foreign keys | 0 orphans — every FK resolves to a generated parent row |
| Enum domains | Every value inside the declared set; weights honored statistically |
| Ranges | Every int/float inside [min, max] |
| Nullability | Non-nullable fields have 0 nulls; nullable fields respect `nullRate` |

## Proof (real subject, 2 Dec 2026; re-run verified 18 Dec 2026)

Request: "Seed our prediction-market app: traders, markets, trades, positions — referential integrity matters." Schema derived from **PredArena's real TypeScript DTOs** (`skills/seed-data-generator/examples/predarena-schema.json`, from `app/src/lib/types.ts`).

| Check class | Result |
|---|---|
| Row counts | 200 traders / 50 markets / 1,000 trades / 300 positions — exact |
| Unique keys | pubkey 200/200 distinct · username 200/200 · email 173/173 non-null · signature 1,000/1,000 · pda 50/50 |
| Foreign keys | trades→markets 0 orphans · trades→traders 0 orphans · positions both FKs 0 orphans |
| Enums | status ∈ {live, expired, resolved} · side/winner ∈ {yes, no} — 0 out-of-domain |
| Ranges | price [0.01, 0.99] · usdc [0.5, 5000] · seedBps [0, 9900] — 0 out of range |
| Composite unique | (marketPda, trader): 300 rows, 300 distinct keys |
| Byte-stability | sha256 `61e6823cbca366f72eb755778e173bf251d64b64aeda453dca32573945dbf75f` identical across reruns; SQL loads into SQLite clean (counts 200/50/1000/300, orphan trades 0) |

**46 verification checks, 0 failed.** Evidence: `skills/seed-data-generator/demo-evidence/predarena-seed.json`; report: `skills/seed-data-generator/examples/predarena-report.md`; generated data: `skills/seed-data-generator/examples/predarena-seed/`.

## Honest limits

Synthetic data: fixed name lists, example.com emails, random base58 pubkeys/signatures (not valid keypairs), uniform/weighted distributions — not fitted to production data. Only declared constraints are enforced; business rules in application code need explicit schema support or your own post-check. Never seed production.

## Pair it with

Seed the data, then prove the code: Test Generator Pro writes tests that run and mutation-checks them against planted bugs. Seed Data Generator is the free on-ramp — see the creator profile.

## License

MIT.
