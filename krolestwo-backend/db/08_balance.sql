-- Etap N: nowa krzywa EXP (łagodniejsza po ok. 15 poziomie): floor(min(40 * 1.35^(lvl-1), 9 * lvl^2.1)).
-- Uruchom po 02_seed.sql. Bezpieczne do powtórzenia. Musi zgadzać się z xpNeeded w public/index.html i src/saveGuard.js.
SET search_path = kc, public;
UPDATE level_exp SET exp_to_next = floor(least(40 * power(1.35, level - 1), 9 * power(level, 2.1)))::bigint WHERE level < 50;
