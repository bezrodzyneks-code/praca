-- Etap L: ekwipunek klasowy. Broń, zbroje, hełmy i buty dla Wojownika (warrior), Maga (mage) i Łotra (archer).
-- Uruchom po 02_seed.sql. Bezpieczne do powtórzenia.
SET search_path = kc, public;

UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'sword1';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'sword2';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'blade1';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'armor2';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'helm1';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'warrior') WHERE code = 'helm2';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'archer') WHERE code = 'armor1';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'archer') WHERE code = 'boots1';
UPDATE items SET class_id = (SELECT id FROM classes WHERE code = 'archer') WHERE code = 'boots2';

INSERT INTO items (code, name, slot, rarity_id, required_level, class_id,
                   atk, def, hp, mp, str, dex, int, crit_pct, heal_hp, heal_mp, bag_slots,
                   stackable, max_stack, buy_price, sell_price)
SELECT v.code, v.name, v.slot, r.id, v.lvl, c.id,
       v.atk, v.def, v.hp, v.mp, v.str, v.dex, v.int, v.crit, v.hh, v.hm, v.bag,
       FALSE, 1, v.buy, v.sell
  FROM (VALUES
 ('plate1','Kolczuga Najemnika','chest','common',1,'warrior', 0,3,0,0,0,0,0,0, 0,0,0, 24,8),
 ('wboots1','Żelazne Trzewiki','boots','common',1,'warrior', 0,2,0,0,0,0,0,0, 0,0,0, 20,7),
 ('wboots2','Obite Stalą Buty','boots','rare',6,'warrior', 0,4,0,0,0,0,0,0, 0,0,0, 80,27),
 ('dagger1','Stalowy Sztylet','weapon','common',1,'archer', 2,0,0,0,0,0,0,0, 0,0,0, 18,6),
 ('dagger2','Ostrze Skrytobójcy','weapon','rare',6,'archer', 5,0,0,0,0,0,0,0, 0,0,0, 70,23),
 ('dagger3','Kły Nocy','weapon','epic',10,'archer', 7,0,0,0,0,0,0,0, 0,0,0, 150,50),
 ('leather2','Pikowana Kurtka Zwiadowcy','chest','rare',6,'archer', 0,4,0,0,0,0,0,0, 0,0,0, 70,23),
 ('hood1','Kaptur Włóczęgi','head','common',1,'archer', 0,1,0,0,0,0,0,0, 0,0,0, 18,6),
 ('hood2','Maska Cienia','head','rare',6,'archer', 1,3,0,0,0,0,0,0, 0,0,0, 75,25),
 ('staff1','Sękata Laska','weapon','common',1,'mage', 3,0,0,0,0,0,0,0, 0,0,0, 20,7),
 ('staff2','Kostur Adepta','weapon','rare',6,'mage', 6,0,0,0,0,0,0,0, 0,0,0, 75,25),
 ('staff3','Berło Arcymaga','weapon','epic',10,'mage', 8,0,0,0,0,0,0,0, 0,0,0, 160,53),
 ('robe1','Szata Ucznia','chest','common',1,'mage', 1,1,0,0,0,0,0,0, 0,0,0, 22,7),
 ('robe2','Szata Czarodzieja','chest','rare',6,'mage', 2,3,0,0,0,0,0,0, 0,0,0, 78,26),
 ('hat1','Spiczasty Kapelusz','head','common',1,'mage', 1,1,0,0,0,0,0,0, 0,0,0, 20,7),
 ('hat2','Diadem Wizjonera','head','rare',6,'mage', 2,2,0,0,0,0,0,0, 0,0,0, 80,27),
 ('sandals1','Sandały Wędrowca','boots','common',1,'mage', 1,1,0,0,0,0,0,0, 0,0,0, 16,5),
 ('sandals2','Trzewiki Astralne','boots','rare',6,'mage', 1,2,0,0,0,0,0,0, 0,0,0, 68,23)
 ) AS v(code, name, slot, rarity, lvl, cls, atk,def,hp,mp,str,dex,int,crit, hh,hm,bag, buy, sell)
  JOIN rarities r ON r.code = v.rarity
  JOIN classes c ON c.code = v.cls
ON CONFLICT (code) DO NOTHING;
