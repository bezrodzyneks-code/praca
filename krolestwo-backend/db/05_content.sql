-- Etap H: nowe potwory (Wydmy Skorpionów, Lodowa Cytadela, Wulkaniczne Kuźnie). Bezpieczne do ponownego uruchomienia.
--  Uruchom po 01-04:  psql -d krolestwo -f db/05_content.sql
-- Statystyki bazowe jak w kliencie (MONSTER_DEFS); trudność (mnożniki HP/ataku od poziomu) nakłada gra przy odradzaniu potwora.
SET search_path = kc, public;

INSERT INTO monsters (code, name, kind, level, hp, atk, def, exp_reward, gold_min, gold_max, is_elite, is_boss, night_only) VALUES
 ('scorpion','Pustynny Skorpion','spider',19,84,14,6,62,20,36,false,false,false),
 ('dunebandit','Bandyta z Wydm','goblin',20,88,15,7,66,21,39,false,false,false),
 ('sandwraith','Widmo Piasków','ghost',21,80,16,7,70,22,42,false,false,false),
 ('sandgolem','Piaskowy Golem','orc',21,330,22,10,280,105,195,true,false,false),
 ('pharaoh','Faraon Piasków','skeleton',22,620,27,12,560,224,416,false,true,false),
 ('icewraith','Lodowe Widmo','ghost',28,150,24,11,114,38,70,false,false,false),
 ('frostgoblin','Mroźny Goblin','goblin',29,158,25,11,118,39,73,false,false,false),
 ('yeti','Yeti Cytadeli','orc',30,560,32,14,450,168,312,true,false,false),
 ('frostqueen','Królowa Mrozu','dragon',32,1100,40,18,900,364,676,false,true,false),
 ('lavaimp','Lawowy Diablik','demon',38,240,38,17,178,59,109,false,false,false),
 ('forgeguard','Strażnik Kuźni','skeleton',40,290,41,18,198,66,122,false,false,false),
 ('magmagolem','Magmowy Golem','orc',41,720,49,22,540,189,351,true,false,false),
 ('forgelord','Pan Kuźni','demon',42,1600,60,27,1150,504,936,false,true,false)
ON CONFLICT (code) DO NOTHING;
