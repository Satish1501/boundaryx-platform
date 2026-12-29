
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from './db.js';
import { requireAuth, allowRoles } from './middleware/auth.js';

const router = Router();
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);
const id = z.coerce.number().int().positive();

router.post('/auth/login', asyncRoute(async (req,res) => {
 const body=z.object({email:z.string().email(),password:z.string().min(8)}).parse(req.body);
 const [rows]=await pool.query('SELECT id,name,email,password_hash,role FROM users WHERE email=? AND is_active=1',[body.email]);
 const user=rows[0];
 if(!user || !(await bcrypt.compare(body.password,user.password_hash))) return res.status(401).json({message:'Email or password is incorrect'});
 const token=jwt.sign({id:user.id,name:user.name,email:user.email,role:user.role},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'12h'});
 res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
}));

// TEMPORARY ADMIN PASSWORD SETUP ROUTE
router.post('/auth/setup-admin', asyncRoute(async (req, res) => {
  const setupSecret = req.headers['x-admin-setup-secret'];

  if (!process.env.ADMIN_SETUP_SECRET ||
      setupSecret !== process.env.ADMIN_SETUP_SECRET) {
    return res.status(403).json({ message: 'Setup not authorized' });
  }

  const body = z.object({
    email: z.string().email(),
    password: z.string().min(12)
  }).parse(req.body);

  const [rows] = await pool.query(
    'SELECT id FROM users WHERE email = ? AND role = ? AND is_active = 1',
    [body.email, 'SUPER_ADMIN']
  );

  if (rows.length !== 1) {
    return res.status(404).json({
      message: 'Active super-admin account not found'
    });
  }

  const passwordHash = await bcrypt.hash(body.password, 12);

  await pool.query(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [passwordHash, rows[0].id]
  );

  res.json({ message: 'Admin password updated successfully' });
}));

router.get('/auth/me',requireAuth,(req,res)=>res.json({user:req.user}));

router.get('/tournaments',requireAuth,asyncRoute(async(req,res)=>{
 const [rows]=await pool.query('SELECT * FROM tournaments ORDER BY created_at DESC');res.json(rows);
}));
router.post('/tournaments',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER'),asyncRoute(async(req,res)=>{
 const b=z.object({   name:z.string().min(3).max(160),   city:z.string().min(2),   season:z.string().trim().min(1, 'Season is required'),   pursePerTeam:z.number().int().positive() }).parse(req.body);
 const slug=b.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString().slice(-5);
 const [r]=await pool.query('INSERT INTO tournaments(name,slug,city,season,purse_per_team,created_by) VALUES(?,?,?,?,?,?)',[b.name,slug,b.city,b.season,b.pursePerTeam,req.user.id]);
 res.status(201).json({id:r.insertId,slug,...b});
}));

router.get('/players',requireAuth,asyncRoute(async(req,res)=>{
 const params=[];let sql='SELECT p.*,t.name tournament_name FROM players p JOIN tournaments t ON t.id=p.tournament_id WHERE 1=1';
 if(req.query.tournamentId){sql+=' AND p.tournament_id=?';params.push(id.parse(req.query.tournamentId));}
 if(req.query.search){sql+=' AND p.full_name LIKE ?';params.push('%'+String(req.query.search).slice(0,80)+'%');}
 sql+=' ORDER BY p.full_name';const [rows]=await pool.query(sql,params);res.json(rows);
}));
router.post('/players',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER'),asyncRoute(async(req,res)=>{
 const b=z.object({tournamentId:id,fullName:z.string().min(2).max(140),city:z.string().optional(),age:z.number().int().min(12).max(60).optional(),role:z.enum(['BATTER','BOWLER','ALL_ROUNDER','WICKETKEEPER']),basePrice:z.number().int().positive()}).parse(req.body);
 const [r]=await pool.query('INSERT INTO players(tournament_id,full_name,city,age,role,base_price) VALUES(?,?,?,?,?,?)',[b.tournamentId,b.fullName,b.city||null,b.age||null,b.role,b.basePrice]);
 res.status(201).json({id:r.insertId,...b,status:'AVAILABLE'});
}));

router.get('/teams',requireAuth,asyncRoute(async(req,res)=>{
 const [rows]=await pool.query(`SELECT tm.*, (tm.purse_total-tm.purse_spent) purse_remaining,
 (SELECT COUNT(*) FROM auction_results ar WHERE ar.team_id=tm.id AND ar.result='SOLD') squad_size
 FROM teams tm ORDER BY tm.name`);res.json(rows);
}));
router.post('/teams',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER'),asyncRoute(async(req,res)=>{
 const b=z.object({tournamentId:id,name:z.string().min(2).max(140),shortCode:z.string().min(2).max(8),purseTotal:z.number().int().positive(),ownerUserId:id.optional()}).parse(req.body);
 const [r]=await pool.query('INSERT INTO teams(tournament_id,name,short_code,purse_total,owner_user_id) VALUES(?,?,?,?,?)',[b.tournamentId,b.name,b.shortCode.toUpperCase(),b.purseTotal,b.ownerUserId||null]);
 res.status(201).json({id:r.insertId,...b,purse_spent:0});
}));

router.get('/auctions/:auctionId',requireAuth,asyncRoute(async(req,res)=>{
 const auctionId=id.parse(req.params.auctionId);
 const [[auction]]=await pool.query('SELECT a.*,t.name tournament_name FROM auctions a JOIN tournaments t ON t.id=a.tournament_id WHERE a.id=?',[auctionId]);
 if(!auction)return res.status(404).json({message:'Auction not found'});
 const [[player]]=auction.current_player_id ? await pool.query('SELECT * FROM players WHERE id=?',[auction.current_player_id]) : [[]];
 const [bids]=await pool.query(`SELECT b.*,tm.name team_name,u.name bidder_name FROM bids b JOIN teams tm ON tm.id=b.team_id JOIN users u ON u.id=b.placed_by WHERE b.auction_id=? ORDER BY b.id DESC LIMIT 25`,[auctionId]);
 res.json({auction,player,bids});
}));
router.post('/auctions/:auctionId/start',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER'),asyncRoute(async(req,res)=>{
 const auctionId=id.parse(req.params.auctionId),conn=await pool.getConnection();
 try{await conn.beginTransaction();
 const [[a]]=await conn.query('SELECT * FROM auctions WHERE id=? FOR UPDATE',[auctionId]);
 if(!a)throw Object.assign(new Error('Auction not found'),{status:404});
 if(a.status==='COMPLETED')throw Object.assign(new Error('Auction is completed'),{status:409});
 const [[p]]=await conn.query("SELECT id FROM players WHERE tournament_id=? AND status='AVAILABLE' ORDER BY id LIMIT 1 FOR UPDATE",[a.tournament_id]);
 if(!p)throw Object.assign(new Error('No available players'),{status:409});
 await conn.query("UPDATE auctions SET status='LIVE',current_player_id=?,started_at=COALESCE(started_at,NOW()) WHERE id=?",[p.id,auctionId]);
 await conn.query("UPDATE players SET status='IN_AUCTION' WHERE id=?",[p.id]);await conn.commit();res.json({status:'LIVE',currentPlayerId:p.id});
 }catch(e){await conn.rollback();throw e}finally{conn.release()}
}));

router.post('/auctions/:auctionId/bid',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER','TEAM_OWNER'),asyncRoute(async(req,res)=>{
 const auctionId=id.parse(req.params.auctionId),b=z.object({teamId:id,amount:z.number().int().positive()}).parse(req.body),conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [[a]]=await conn.query('SELECT * FROM auctions WHERE id=? FOR UPDATE',[auctionId]);
  if(!a||a.status!=='LIVE'||!a.current_player_id)throw Object.assign(new Error('Auction is not accepting bids'),{status:409});
  const [[team]]=await conn.query('SELECT * FROM teams WHERE id=? AND tournament_id=? FOR UPDATE',[b.teamId,a.tournament_id]);
  if(!team)throw Object.assign(new Error('Team does not belong to this tournament'),{status:400});
  if(req.user.role==='TEAM_OWNER' && team.owner_user_id!==req.user.id)throw Object.assign(new Error('You can only bid for your own team'),{status:403});
  const [[last]]=await conn.query('SELECT amount FROM bids WHERE auction_id=? AND player_id=? ORDER BY id DESC LIMIT 1',[auctionId,a.current_player_id]);
  const [[player]]=await conn.query('SELECT base_price FROM players WHERE id=?',[a.current_player_id]);
  const minimum=last?last.amount+a.bid_increment:player.base_price;
  if(b.amount<minimum)throw Object.assign(new Error(`Minimum bid is ₹${minimum}`),{status:400});
  if(team.purse_total-team.purse_spent<b.amount)throw Object.assign(new Error('Insufficient team purse'),{status:400});
  const [r]=await conn.query('INSERT INTO bids(auction_id,player_id,team_id,amount,placed_by) VALUES(?,?,?,?,?)',[auctionId,a.current_player_id,b.teamId,b.amount,req.user.id]);
  await conn.commit();
  const payload={id:r.insertId,auctionId,playerId:a.current_player_id,teamId:b.teamId,teamName:team.name,amount:b.amount,bidder:req.user.name};
  req.io.to(`auction:${auctionId}`).emit('auction:bid',payload);res.status(201).json(payload);
 }catch(e){await conn.rollback();throw e}finally{conn.release()}
}));
router.post('/auctions/:auctionId/close-player',requireAuth,allowRoles('SUPER_ADMIN','ORGANIZER'),asyncRoute(async(req,res)=>{
 const auctionId=id.parse(req.params.auctionId),b=z.object({result:z.enum(['SOLD','UNSOLD'])}).parse(req.body),conn=await pool.getConnection();
 try{await conn.beginTransaction();
 const [[a]]=await conn.query('SELECT * FROM auctions WHERE id=? FOR UPDATE',[auctionId]);
 if(!a||a.status!=='LIVE'||!a.current_player_id)throw Object.assign(new Error('No active player'),{status:409});
 const [[last]]=await conn.query('SELECT * FROM bids WHERE auction_id=? AND player_id=? ORDER BY id DESC LIMIT 1',[auctionId,a.current_player_id]);
 if(b.result==='SOLD'&&!last)throw Object.assign(new Error('A player without bids cannot be marked sold'),{status:400});
 if(b.result==='SOLD'){
  await conn.query('UPDATE teams SET purse_spent=purse_spent+? WHERE id=?',[last.amount,last.team_id]);
  await conn.query("UPDATE players SET status='SOLD' WHERE id=?",[a.current_player_id]);
  await conn.query("INSERT INTO auction_results(auction_id,player_id,team_id,final_price,result,closed_by) VALUES(?,?,?,?,?,?)",[auctionId,a.current_player_id,last.team_id,last.amount,'SOLD',req.user.id]);
 }else{
  await conn.query("UPDATE players SET status='UNSOLD' WHERE id=?",[a.current_player_id]);
  await conn.query("INSERT INTO auction_results(auction_id,player_id,result,closed_by) VALUES(?,?,?,?)",[auctionId,a.current_player_id,'UNSOLD',req.user.id]);
 }
 const [[next]]=await conn.query("SELECT id FROM players WHERE tournament_id=? AND status='AVAILABLE' ORDER BY id LIMIT 1 FOR UPDATE",[a.tournament_id]);
 await conn.query('UPDATE auctions SET current_player_id=?,status=? WHERE id=?',[next?.id||null,next?'LIVE':'COMPLETED',auctionId]);
 if(next)await conn.query("UPDATE players SET status='IN_AUCTION' WHERE id=?",[next.id]);
 await conn.commit();const payload={result:b.result,playerId:a.current_player_id,nextPlayerId:next?.id||null,status:next?'LIVE':'COMPLETED'};
 req.io.to(`auction:${auctionId}`).emit('auction:state',payload);res.json(payload);
 }catch(e){await conn.rollback();throw e}finally{conn.release()}
}));
export default router;
