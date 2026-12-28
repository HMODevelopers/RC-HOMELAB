import { Server as HttpServer, IncomingMessage } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { Request } from 'express';
import { session, permissions } from './access';
import { setMetricsNotifier } from './metrics';
export function setupMetricsSocket(server:HttpServer){
 const wss=new WebSocketServer({noServer:true,maxPayload:1024});
 async function allowed(req:IncomingMessage){
  const cookies:Record<string,string>={}; for(const part of (req.headers.cookie||'').split(';')){const i=part.indexOf('=');if(i>0)cookies[part.slice(0,i).trim()]=part.slice(i+1).trim();}
  const user=await session({cookies} as Request);const p=await permissions(user.id);return p.superadmin||p.permissions.includes('metrics.read');
 }
 server.on('upgrade',(req,socket,head)=>{if(req.url!=='/api/v1/metrics/live'||!['http://localhost:4200','http://127.0.0.1:4200'].includes(req.headers.origin||'')){socket.destroy();return;} void allowed(req).then(ok=>{if(!ok){socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));}).catch(()=>socket.destroy());});
 wss.on('connection',(ws,req)=>{const timer=setInterval(()=>{void allowed(req).then(ok=>{if(!ok)ws.close(1008);}).catch(()=>ws.close(1008));},15000);ws.on('close',()=>clearInterval(timer));ws.on('error',()=>{});});
 setMetricsNotifier(()=>{for(const ws of wss.clients)if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:'metrics.updated'}));});
}
