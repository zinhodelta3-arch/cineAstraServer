import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function board() {
  let ms = 0, taskId = 0, level = 0;
  const tasks = new Map(), watches = {}, network = {}, serial = {}, distance = [200, 200], sent = [], screen = [];
  const queue = (fn, delay, repeat = 0) => {const id = ++taskId; tasks.set(id, {fn, at:ms+delay, repeat}); return id;};
  const mqtt = { on: (name, fn) => {network[name]=fn;}, connect:()=>{network.connected();}, subscribe:()=>{network.subscribed();},
    publish:(topic, message)=>sent.push({topic, data:JSON.parse(message)}), disconnect:()=>network.disconnected() };
  const context = {console:{log(){}},Math,JSON,String,Boolean,
    setInterval:(fn,delay)=>queue(fn,delay,delay),setTimeout:(fn,delay)=>queue(fn,delay),clearTimeout:id=>tasks.delete(id),
    clearInterval:id=>tasks.delete(id), getTime:()=>1000+ms/1000,
    pinMode(){}, digitalWrite(){}, analogWrite:(pin,v)=>{if(pin===14)level=v;},
    setWatch:(fn,pin)=>{watches[pin]=fn;},
    digitalPulse:(pin)=>{
      const index=pin===19?0:1, echo=index===0?18:13, cm=distance[index];
      if(cm===null) return;
      const rise=1000+(ms+.1)/1000;
      queue(()=>watches[echo]({state:true,time:rise}),.1);
      queue(()=>watches[echo]({state:false,time:rise+cm/17000}),.1+cm/17);
    },
    I2C1:{setup(){}}, Serial2:{setup(){},on:(name,fn)=>{serial[name]=fn;}},
    require:name=>name==='Wifi'?{connect:(_s,_p,cb)=>cb(null),getStatus:()=>({station:'connected'})}:name==='MQTT'?{create:()=>mqtt}:name==='HD44780'?{connectI2C:()=>({clear:()=>{screen.length=0;},setCursor(){},print:text=>screen.push(text)})}:null
  };
  for(const n of [2,14,19,18,23,13,21,22,16,17]) context['D'+n]=n;
  vm.createContext(context); vm.runInContext(readFileSync(new URL('../esp32-cineastra.example.js',import.meta.url),'utf8'),context);
  function advance(amount) {
    const until=ms+amount;
    while(true){let selected=null;for(const [id,t] of tasks)if(t.at<=until&&(!selected||t.at<selected[1].at))selected=[id,t];
      if(!selected)break; const [id,t]=selected;ms=t.at;if(t.repeat)t.at+=t.repeat;else tasks.delete(id);t.fn();}
    ms=until;
  }
  function result(approved, id=context.pendente?.id, retain=false){network.publish({topic:'cinema/ESP32_CINEMA/resultado',message:JSON.stringify({id,approved}),retain});}
  return {context, advance, result, distance, serial, sent, screen, get level(){return level;}};
}
test('normal mostra Bem-vindo; presença liga e ausência/eco perdido apaga LED',()=>{
  const b=board(); assert.equal(b.context.estado,'NORMAL'); assert.equal(b.screen[0],'Bem-vindo');
  b.distance[0]=40;b.advance(400);assert.equal(b.level,1);
  b.distance[0]=null;b.advance(400);assert.equal(b.level,0);
});
test('resultado só aparece após 5s, ignora outra leitura e a ausência não cancela liberação',()=>{
  const b=board();b.context.lerQR('a'.repeat(43));const id=b.context.pendente.id;
  b.context.lerQR('b'.repeat(43));assert.equal(b.context.pendente.id,id);
  b.result(true);b.advance(4900);assert.equal(b.context.estado,'PROCESSANDO');
  assert.ok(b.level>0&&b.level<1);b.advance(200);assert.equal(b.context.estado,'LIBERADO');
  b.advance(2000);assert.equal(b.context.estado,'LIBERADO');
});
test('ID incorreto e resposta retida não liberam; timeout nega após 12s',()=>{
  const b=board();b.context.lerQR('a'.repeat(43));b.result(true,'outro_id');b.result(true,undefined,true);
  b.advance(12100);assert.equal(b.context.estado,'NEGADO');assert.equal(b.level,0);
  b.advance(3000);assert.equal(b.context.estado,'NORMAL');
});
test('nega por 3s com LED apagado mesmo com presença',()=>{
  const b=board();b.distance[0]=30;b.advance(400);b.context.lerQR('a'.repeat(43));b.result(false);
  b.advance(5100);assert.equal(b.context.estado,'NEGADO');assert.equal(b.level,0);
  b.advance(3100);assert.equal(b.context.estado,'NORMAL');assert.equal(b.level,1);
});
test('sensor 2 exige livre e duas medidas próximas; sinaliza fechado por 3s',()=>{
  const b=board();b.distance[1]=30;b.context.lerQR('a'.repeat(43));b.result(true);b.advance(5500);
  assert.equal(b.context.estado,'LIBERADO');
  b.distance[1]=200;b.advance(400);b.distance[1]=30;b.advance(550);
  assert.equal(b.context.estado,'FECHADO');assert.equal(b.screen[0],'Catraca fechada');
  assert.ok(b.sent.some(item=>item.data.event==='PASSAGEM'));
  b.advance(3100);assert.equal(b.context.estado,'NORMAL');
});
test('UART concatena dados fragmentados e aceita terminador CR/LF',()=>{
  const b=board();b.serial.data('a'.repeat(20));b.advance(15);b.serial.data('a'.repeat(23)+'\r\n');
  assert.equal(b.context.estado,'PROCESSANDO');
  assert.equal(b.sent.find(item=>item.topic.endsWith('/validar')).data.code,'a'.repeat(43));
});
