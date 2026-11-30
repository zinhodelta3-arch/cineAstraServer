import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createServer as netServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { connectAsync } from 'mqtt';
import { createHash } from 'node:crypto';

async function freePort() {const s=netServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p;}
test('HTTP + broker MQTT + contrato do backend: login, consumo único e recusa da reutilização', {timeout:15000}, async t => {
  let consumed=0, used=false;
  const backend=createServer(async(req,res)=>{
    let text='';for await(const c of req)text+=c;const data=text?JSON.parse(text):{};
    const send=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(body));};
    const ok=data=>send(200,{success:true,data});
    if(req.url==='/api/auth/login'){assert.equal(data.profile,'EQUIPE');return ok({accessToken:'test_staff_access_token_123456789'});}
    if(req.headers.authorization!=='Bearer test_staff_access_token_123456789')return send(401,{success:false,message:'Não autorizado'});
    if(req.url==='/api/users/me')return ok({id:'1',name:'Teste',role:'ADMIN',status:'ATIVO'});
    if(req.url==='/api/tickets/validate')return ok({id:'7',type:'INGRESSO_SESSAO',valid:!used,status:used?'UTILIZADO':'GERADO',halfEvidenceRequired:false});
    if(req.url==='/api/tickets/consume'){consumed++;used=true;return ok({id:'7',type:'INGRESSO_SESSAO',status:'UTILIZADO',presence:'DENTRO'});}
    send(404,{});
  });
  backend.listen(0,'127.0.0.1');await once(backend,'listening');t.after(()=>backend.close());
  const httpPort=await freePort(),mqttPort=await freePort();
  const child=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,
    IOT_HTTP_PORT:String(httpPort),MQTT_EMBUTIDO:'true',MQTT_PORT:String(mqttPort),MQTT_USER:'test',MQTT_PASSWORD:'test-password',BACKEND_TOKEN:'',
    BACKEND_URL:`http://127.0.0.1:${backend.address().port}`},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill('SIGTERM'));
  await new Promise((resolve,reject)=>{
    let output='';const timeout=setTimeout(()=>reject(new Error(output)),5000);
    child.on('exit',()=>{clearTimeout(timeout);reject(new Error(output));});
    child.stdout.on('data',c=>{output+=c;if(output.includes('[mqtt]')){clearTimeout(timeout);resolve();}});
    child.stderr.on('data',c=>{output+=c;});
  });
  const origin=`http://127.0.0.1:${httpPort}`;
  const headers={'Content-Type':'application/json','X-IOT-UI':'1',Origin:origin};
  const post=(path,data)=>fetch(origin+path,{method:'POST',headers,body:JSON.stringify(data)});
  const page=await fetch(origin+'/previa.html');const html=await page.text();
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(page.headers.get('content-security-policy').includes(createHash('sha256').update(script).digest('base64')));
  assert.equal((await post('/api/login',{email:'test@cineastra.test',password:'fixture'})).status,200);
  const denied=await fetch(origin+'/api/logout',{method:'POST',headers:{...headers,Origin:'http://untrusted.test'},body:'{}'});
  assert.equal(denied.status,403);
  const mqtt=await connectAsync(`mqtt://127.0.0.1:${mqttPort}`,{username:'test',password:'test-password',clientId:'integration-device'});
  t.after(()=>mqtt.end(true));
  await mqtt.subscribeAsync('cinema/ESP32_CINEMA/resultado',{qos:1});
  async function scan(id){
    const result=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Sem resposta MQTT')),3000);
      const handler=(_topic,payload)=>{const r=JSON.parse(payload);if(r.id===id){clearTimeout(timeout);mqtt.off('message',handler);resolve(r);}};mqtt.on('message',handler);});
    await mqtt.publishAsync('cinema/ESP32_CINEMA/validar',JSON.stringify({id,code:'a'.repeat(43)}),{qos:1,retain:false});return result;
  }
  assert.equal((await scan('integration_001')).approved,true);
  assert.equal((await scan('integration_001')).approved,true);assert.equal(consumed,1);
  assert.equal((await scan('integration_002')).approved,false);assert.equal(consumed,1);
});
