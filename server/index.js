import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import { google } from 'googleapis';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app=express();
const PORT=process.env.PORT||3001;
const __dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(cors({origin:process.env.APP_ORIGIN||'http://localhost:5173',credentials:true}));
app.use(express.json());
app.use(session({secret:process.env.SESSION_SECRET||'replace-this-session-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'}}));

const oauthClient=()=>new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,process.env.GOOGLE_REDIRECT_URI||'http://localhost:3001/api/auth/google/callback');
const requireAuth=(req,res,next)=>{if(!req.session.tokens)return res.status(401).json({error:'Connect your YouTube account first.'});next();};
const youtubeFor=req=>{const auth=oauthClient();auth.setCredentials(req.session.tokens);return google.youtube({version:'v3',auth});};

app.get('/api/auth/google',(req,res)=>{
 if(!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return res.status(503).json({error:'Add Google OAuth credentials to server/.env first.'});
 const auth=oauthClient();
 const url=auth.generateAuthUrl({access_type:'offline',prompt:'consent',scope:['https://www.googleapis.com/auth/youtube.force-ssl','https://www.googleapis.com/auth/youtube.readonly']});
 res.redirect(url);
});
app.get('/api/auth/google/callback',async(req,res)=>{
 try{const {tokens}=await oauthClient().getToken(req.query.code);req.session.tokens=tokens;res.redirect((process.env.APP_ORIGIN||'http://localhost:5173')+'/?connected=1');}
 catch(e){res.redirect((process.env.APP_ORIGIN||'http://localhost:5173')+'/?authError='+encodeURIComponent('Google authorization failed.'));}
});
app.get('/api/auth/status',(req,res)=>res.json({connected:!!req.session.tokens}));
app.post('/api/auth/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/channel',requireAuth,async(req,res)=>{try{const r=await youtubeFor(req).channels.list({part:['snippet','statistics'],mine:true});res.json(r.data.items?.[0]||null);}catch(e){res.status(500).json({error:e.message});}});
app.get('/api/comments',requireAuth,async(req,res)=>{
 try{const yt=youtubeFor(req);const videos=await yt.videos.list({part:['snippet'],myRating:'like',maxResults:1}).catch(()=>({data:{items:[]}}));
 const channel=await yt.channels.list({part:['id'],mine:true});const channelId=channel.data.items?.[0]?.id;
 const r=await yt.commentThreads.list({part:['snippet','replies'],allThreadsRelatedToChannelId:channelId,order:'time',maxResults:100});
 res.json({items:r.data.items||[]});}catch(e){res.status(500).json({error:e.message});}
});
app.post('/api/comments/:id/reply',requireAuth,async(req,res)=>{try{const r=await youtubeFor(req).comments.insert({part:['snippet'],requestBody:{snippet:{parentId:req.params.id,textOriginal:String(req.body.text||'').slice(0,10000)}}});res.json(r.data);}catch(e){res.status(500).json({error:e.message});}});
app.post('/api/comments/:id/moderate',requireAuth,async(req,res)=>{try{const status=req.body.status;if(!['heldForReview','rejected','published'].includes(status))return res.status(400).json({error:'Invalid moderation status'});await youtubeFor(req).comments.setModerationStatus({id:[req.params.id],moderationStatus:status,banAuthor:false});res.json({ok:true,status});}catch(e){res.status(500).json({error:e.message});}});
app.get('/api/health',(_,res)=>res.json({ok:true}));
if(process.env.NODE_ENV==='production'){const dist=path.resolve(__dirname,'../dist');app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')));}
app.listen(PORT,()=>console.log('ReplyPilot API listening on '+PORT));
