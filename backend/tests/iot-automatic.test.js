import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { connectAsync } from 'mqtt';
import { startServer } from '../src/server.js';
import { validateEnv } from '../src/config/env.js';
import { testEnvironment } from './helpers.js';
import { resolveReaderLocation } from '../src/iot/lib/automatic.js';

test('a unidade IoT precisa existir e ser única no banco do ambiente', async () => {
    const school = { IOT_LOCATION_NAME: 'CineAstra Shopping ABC', IOT_LOCATION_CITY: 'Santo André', IOT_LOCATION_STATE: 'SP' };
    const database = { async execute(sql, args) {
        assert.match(sql, /status = 'ATIVO'/);
        return [args.length === 1 ? [] : [{ id_local: 3 }, { id_local: 7 }]];
    } };
    await assert.rejects(resolveReaderLocation(database, { IOT_LOCATION_ID: '900002' }), /exatamente uma/);
    await assert.rejects(resolveReaderLocation(database, school), /exatamente uma/);
    await assert.rejects(resolveReaderLocation(database, { ...school, IOT_LOCATION_ID: '7' }), /por ID ou por nome/);
});

test('o backend inicia a portaria MQTT sem prévia ou sessão de funcionário', { timeout: 10000 }, async t => {
    const probe=createServer();
    probe.listen(0,'127.0.0.1');
    await once(probe,'listening');
    const port=probe.address().port;
    await new Promise(resolve=>probe.close(resolve));

    const password=randomBytes(16).toString('hex');
    const settings={IOT_DEVICE_ID:'ESP32_TESTE',IOT_LOCATION_ID:'',IOT_LOCATION_NAME:'CineAstra Shopping ABC',
        IOT_LOCATION_CITY:'Santo André',IOT_LOCATION_STATE:'SP',MQTT_EMBUTIDO:'true',
        MQTT_PORT:String(port),MQTT_USER:'fixture',MQTT_PASSWORD:password};
    const previous=Object.fromEntries(Object.entries(settings).map(([name])=>[name,process.env[name]]));
    Object.assign(process.env,settings);
    t.after(()=>{
        for(const [name,value] of Object.entries(previous)){
            if(value===undefined)delete process.env[name];
            else process.env[name]=value;
        }
    });

    let used=false;
    const events=[];
    const execute=async(sql,args)=>{
        if (sql.startsWith('SELECT id_local FROM locais')) {
            assert.deepEqual(args,['CineAstra Shopping ABC','Santo André','SP']);
            return [[{id_local:7}]];
        }
        if (sql.includes('WHERE t.codigo=?')) return [[{id_ticket:'1',id_item:'2',tipo:'INGRESSO_SESSAO',
            pedido_status:'PAGO',status:used?'UTILIZADO':'GERADO',id_local:'7',tipo_ingresso:'INTEIRA',unidade:1}]];
        if (sql.startsWith('UPDATE tickets SET')) {
            assert.deepEqual(args,[null,null,'1']);
            used=true;
            return [{affectedRows:1}];
        }
        if (sql.startsWith('INSERT INTO ticket_passagens')) return [{insertId:1}];
        if (sql.includes('INSERT INTO auditoria_eventos')) events.push(args[3]);
        return [[]];
    };
    const runtime=await startServer({...validateEnv(testEnvironment({IOT_BRIDGE_ENABLED:'true'})),port:0},{
        database:{execute,async ping(){},async close(){},transaction:fn=>fn({execute})},
        logQueue:{enqueue(){},async close(){}},
        retention:{start(){},async close(){}},
    });
    t.after(()=>runtime.close());
    const broker=`mqtt://127.0.0.1:${port}`;
    await assert.rejects(connectAsync(broker,{clientId:'outro',username:'fixture',password,reconnectPeriod:0}));
    const mqtt=await connectAsync(broker,{clientId:settings.IOT_DEVICE_ID,username:'fixture',password,reconnectPeriod:0});
    t.after(()=>mqtt.endAsync(true));

    const prefix='cinema/ESP32_TESTE';
    await assert.rejects(mqtt.subscribeAsync('cinema/+/resultado'),error=>error.packet?.granted?.[0]===128);
    await mqtt.subscribeAsync(`${prefix}/resultado`);
    async function scan(id){
        const message=once(mqtt,'message',{signal:AbortSignal.timeout(2500)});
        await mqtt.publishAsync(`${prefix}/validar`,JSON.stringify({id,code:'a'.repeat(43)}));
        const [,payload]=await message;
        return JSON.parse(payload);
    }
    assert.equal((await scan('automatico_001')).approved,true);
    assert.equal((await scan('automatico_001')).approved,true);
    assert.equal((await scan('automatico_002')).approved,false);
    assert.deepEqual(events,['TICKET.IOT_CONSUMED']);
    await mqtt.endAsync(true);
});
