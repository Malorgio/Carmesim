#!/usr/bin/env bash
# Many connections fighting for the same key at the same moment. Needs a real PostgreSQL in $DATABASE_URL: an EMPTY test database with server/schema.sql applied.
set -euo pipefail
q() { psql "$DATABASE_URL" -XqAt -v ON_ERROR_STOP=1 -c "$1"; }
join() { psql "$DATABASE_URL" -XqAt -c "set request.headers = '{\"cf-connecting-ip\":\"$RANDOM.$RANDOM\"}'" -c "select coalesce(public.cr_join('$1', '$2', '$2', 'password1', 'lua', true) ->> 'error', 'ok')" 2>&1 | tail -1; }
want() { if [ "$1" != "$2" ]; then echo "FAIL  $3: got $1, expected $2"; exit 1; fi; echo "ok    $3"; }
out=$(mktemp -d); q "select carmesim.found('[{\"login\":\"FounderA\",\"password\":\"secret1\"},{\"login\":\"FounderB\",\"password\":\"secret2\"},{\"login\":\"FounderC\",\"password\":\"secret3\"}]')" > /dev/null

key=$(q "select code from carmesim.keys order by id limit 1"); for i in $(seq 1 20); do join "$key" "racer$i" > "$out/a$i" & done; wait
want "$(cat "$out"/a* | grep -c '^ok$')" 1 "20 people with one key: one enters"; want "$(q 'select count(*) from carmesim.accounts')" 4 "and only one account exists"; want "$(q "select count(*) from carmesim.keys where state = 'used'")" 1 "and only one key is spent"

i=0; for key in $(q "select code from carmesim.keys where state = 'available' and dest_gen = 2 order by id limit 4"); do i=$((i + 1)); join "$key" "samename" > "$out/b$i" & done; wait
want "$(cat "$out"/b* | grep -c '^ok$')" 1 "4 keys with one login at once: one account"; want "$(q "select count(*) from carmesim.keys where state = 'used'")" 2 "and the other keys stay unspent"

# The whole tree, every key disputed by three people at once.
for g in $(seq 2 13); do n=0; for key in $(q "select code from carmesim.keys where state = 'available' and dest_gen = $g"); do n=$((n + 1)); for r in 1 2 3; do join "$key" "g$g.$n.$r" > "$out/c$g.$n.$r" & done; done; wait; want "$(q "select count(*) from carmesim.accounts where gen = $g")" 9 "generation $g, three rivals for each key: nine members"; done
want "$(q 'select count(*) from carmesim.accounts')" 111 "111 accounts, not one more"; want "$(q "select count(*) from carmesim.keys where state = 'available'")" 0 "no key left"; want "$(q 'select count(*) from carmesim.keys')" 108 "108 keys were issued in total"
want "$(join "$key" "late")" complete "the door answers that the lineage is complete"

# Two decisions for the same position of one match.
a=$(q "select public.cr_login('FounderA', 'secret1') ->> 'token'"); b=$(q "select public.cr_login('FounderB', 'secret2') ->> 'token'"); d='{"name":"T","cards":{"1":4,"2":4,"3":4,"4":4,"5":4}}'
t=$(q "select public.cr_table_new('$a', 2, 1, '$d', '1.0.0') ->> 'id'"); q "select public.cr_table_join('$b', (select code from carmesim.tables where id = '$t'), '$d', '1.0.0')" > /dev/null; q "select public.cr_table_start('$a', '$t', '[]')" > /dev/null
for i in $(seq 1 10); do for s in "$a" "$b"; do q "select coalesce(public.cr_move('$s', '$t', 0, 'pick', '[\"x\",$i]') ->> 'error', 'ok')" > "$out/d$i.${s:0:6}" & done; done; wait
want "$(cat "$out"/d* | grep -c '^ok$')" 1 "20 decisions for one position: one is kept"; want "$(q "select moves from carmesim.tables where id = '$t'")" 1 "and the list has one entry"; echo "all races passed"
