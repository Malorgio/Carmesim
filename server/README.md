# Carmesim server

One PostgreSQL database and nothing else to host. The game calls the `cr_*` functions through Supabase's REST address; every rule of Progeny runs inside the database.

## Set it up

1. Create a project at supabase.com (the free plan is enough for 111 accounts).
2. SQL Editor: paste `schema.sql` and run it once.
3. SQL Editor: run the founding, once, with your three names. Keep this text out of the repository, because it holds passwords (`*.local.sql` is ignored by git).

   ```sql
   select * from carmesim.found('[
     {"login": "...", "password": "...", "admin": true},
     {"login": "...", "password": "..."},
     {"login": "...", "password": "..."}
   ]');
   ```

   It answers with the nine keys. A second founding is refused.
4. Project Settings, API: copy the project URL and the publishable (anon) key into `js/config.js`. Both are public by design. Never use the secret key there.

While `js/config.js` is empty the game works as before, with local profiles and bots.

## What guards what

| Rule | Where it is enforced |
| --- | --- |
| 111 accounts | `unique (gen, ordinal)`, ordinal up to 3 in generation 1 and 9 in the others, generation up to 13 |
| One key per descendant, three per founder, none for generation 13 | `check` and `unique (owner, slot)` on `keys` |
| One account per key | `unique` on `accounts.key_id` and `keys.used_by`, key row locked during `cr_join` |
| No cycle, no self-reference, no false generation | composite foreign key: the origin must be in the generation right above, in the same lineage |
| Origin, generation and spent keys never change; nothing is deleted | `guard` triggers, which also stop the database owner |
| No key outside the rules | no function issues one except the founding and a successful entry |
| Passwords | bcrypt; 6 wrong guesses from one address close that login for 15 minutes |
| Sessions | random 256-bit token, only its SHA-256 is stored, 60 days |
| Tables | row level security on, no grants; the public role can run `cr_*` and nothing else |

Suspending keeps everything in place and blocks the member and their unused key. Erasing removes name, login and password, keeps the place in the tree, and revokes the unused key. The community also closes if no key is left alive, because then nobody can ever enter.

## Online tables

A match is a seed, the seats and an ordered list of decisions. Each game runs the same rules engine over that list, and every decision carries a summary of the table, so two games that disagree stop instead of drifting apart. A decision enters the list only at the exact position its author saw, and its seat comes from the session.

**Known limit:** each game rebuilds the whole table, so a player who inspects their own program's memory could see hidden cards. The server decides who may act, not whether a card should be secret. This fits an invitation-only group; a public, ranked game would need the engine on the server.

Tables idle for 30 days are removed.

## Tests

`tests/progeny.sql` covers the six scenarios and the tables, `tests/race.sh` makes many connections dispute the same key. Both need an empty test database and run in GitHub Actions (`server.yml`). Never run them on the real one.
