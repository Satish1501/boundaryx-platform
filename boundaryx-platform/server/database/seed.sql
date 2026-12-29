USE boundaryx;
-- Development-only password hash for BoundaryX@123 (bcrypt cost 10).
INSERT INTO users (name,email,password_hash,role)
VALUES ('BoundaryX Admin','admin@boundaryx.local','$2a$10$7EqJtq98hPqEX7fNZaFWoO5uVQ9g1n9K7Z7s5b5N6F0w3d9h8c3eK','SUPER_ADMIN')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Create sample tournament only when absent.
INSERT INTO tournaments (name,slug,city,season,status,purse_per_team,created_by)
SELECT 'Harbour Premier League','harbour-premier-league-2026','Mumbai','2026','AUCTION',10000000,id
FROM users WHERE email='admin@boundaryx.local'
AND NOT EXISTS (SELECT 1 FROM tournaments WHERE slug='harbour-premier-league-2026');

INSERT INTO teams (tournament_id,name,short_code,primary_color,purse_total)
SELECT t.id, x.name, x.code, x.color, 10000000
FROM tournaments t
JOIN (
 SELECT 'Mumbai Mavericks' name,'MM' code,'#2F80ED' color UNION ALL
 SELECT 'Thane Titans','TT','#8B5CF6' UNION ALL
 SELECT 'Navi Mumbai XI','NX','#06B6D4' UNION ALL
 SELECT 'Panvel Panthers','PP','#F97316'
) x
WHERE t.slug='harbour-premier-league-2026'
AND NOT EXISTS (SELECT 1 FROM teams z WHERE z.tournament_id=t.id AND z.name=x.name);

INSERT INTO players (tournament_id,full_name,city,age,role,base_price)
SELECT t.id,x.name,x.city,x.age,x.role,x.price
FROM tournaments t
JOIN (
 SELECT 'Arjun Sharma' name,'Mumbai' city,24 age,'BATTER' role,20000 price UNION ALL
 SELECT 'Rohan Desai','Thane',26,'ALL_ROUNDER',30000 UNION ALL
 SELECT 'Kunal Jadhav','Navi Mumbai',23,'BOWLER',20000 UNION ALL
 SELECT 'Sameer Khan','Mumbai',25,'WICKETKEEPER',25000 UNION ALL
 SELECT 'Aditya More','Panvel',22,'BATTER',20000
) x
WHERE t.slug='harbour-premier-league-2026'
AND NOT EXISTS (SELECT 1 FROM players p WHERE p.tournament_id=t.id AND p.full_name=x.name);

INSERT INTO auctions (tournament_id,name,status,bid_increment)
SELECT id,'Harbour Premier League 2026 — Main Auction','DRAFT',5000
FROM tournaments t
WHERE slug='harbour-premier-league-2026'
AND NOT EXISTS (SELECT 1 FROM auctions a WHERE a.tournament_id=t.id);
