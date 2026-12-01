// CineAstra — JavaScript para ESP32 com firmware Espruino.
// Não é Arduino/C++. Envie este arquivo pela extensão/IDE Espruino.
// Pinos dos ultrassônicos e LEDs mantidos conforme seu segundo código.
var CFG = {
  WIFI_SSID: "PREENCHA_O_NOME_DO_WIFI",
  WIFI_PASS: "PREENCHA_A_SENHA_DO_WIFI",
  MQTT_BROKER: '10.189.87.230', // IP do PC que executa iniciar.bat, na mesma rede.
  MQTT_PORT: 1883,
  MQTT_USER: 'cineastra',
  MQTT_PASS: "PREENCHA_A_SENHA_DO_MQTT", // Igual a MQTT_PASSWORD no iot/.env.
  DEVICE_ID: 'ESP32_CINEMA',
  LOCATION_NAME: "CineAstra Shopping ABC",
  LOCATION_ID: 900002, // Identificação do leitor; a unidade é validada pelo backend.
  LED_POWER: D2,
  LED: D14,
  US1_TRIGGER: D19,
  US1_ECHO: D18,
  US2_TRIGGER: D23,
  US2_ECHO: D13,
  LCD_SDA: D21,
  LCD_SCL: D22,
  LCD_ADDRESS: 0x27,
  LCD_ATIVO: true,
  DIST_PRESENCA: 80,
  DIST_PASSAGEM: 80,
  TEMPO_PROCESSANDO: 5000,
  TEMPO_RESPOSTA: 12000,
  TEMPO_NEGADO: 3000,
  TEMPO_FECHADO: 3000,
  // Leitor serial TTL com saída de texto, final CR/LF ou silêncio de 80 ms.
  QR_RX: D16, // RX do ESP recebe TX do leitor.
  QR_TX: D17,
  QR_BAUD: 9600,
  QR_MODULO_NOME: 'qrcode.js',
  // true para usar o MESMO módulo qrcode.js que você já usa na extensão.
  // false usa o leitor UART acima, sem depender de módulo externo.
  QR_MODULO_ORIGINAL: false
};

var estado = 'NORMAL', desde = 0, presenca = false;
var pendente = null, mqtt = null, wifi = null, lcd = null;
var mqttPronto = false, conectandoMqtt = false, conectandoWifi = false;
var tentativaMqtt = 0, tentativaWifi = 0, inicioMqtt = 0;
var prefixo = 'cinema/' + CFG.DEVICE_ID;
var boot = '', sequencia = 0, armado = false, perto2 = 0;
var sensores = [], proximoSensor = 0;
var bufferQR = '', timerQR = null, ultimoQR = '', instanteQR = 0;

function texto(linha1, linha2) {
  console.log(linha1 + (linha2 ? ' | ' + linha2 : ''));
  if (!lcd) return;
  try {
    lcd.clear(); lcd.setCursor(0, 0); lcd.print(linha1.substr(0, 16));
    lcd.setCursor(0, 1); lcd.print((linha2 || '').substr(0, 16));
  } catch (e) { console.log('Confira o display I2C: ' + e); }
}
function enviar(topico, objeto) {
  if (mqttPronto) mqtt.publish(prefixo + '/' + topico, JSON.stringify(objeto), { qos: 0, retain: false });
}
function publicarEstado() { enviar('estado', { state: estado, presence: presenca }); }
function mudar(novo) {
  estado = novo; desde = getTime();
  if (novo === 'NORMAL') { pendente = null; texto('Bem-vindo', 'Leia seu QR Code'); }
  if (novo === 'PROCESSANDO') texto('Processando', 'Aguarde...');
  if (novo === 'LIBERADO') { armado = false; perto2 = 0; texto('Acesso liberado', 'Pode passar'); }
  if (novo === 'NEGADO') texto('Acesso negado', 'Tente novamente');
  if (novo === 'FECHADO') texto('Catraca fechada', 'Passagem feita');
  publicarEstado();
}
function negar(motivo) {
  console.log('Negado: ' + motivo);
  mudar('NEGADO');
}

// Pode chamar lerQR('codigo') pelo console para testar sem leitor físico.
function lerQR(dados) {
  if (estado !== 'NORMAL') return;
  var codigo = String(dados).trim();
  if (!codigo || codigo.length > 2048) return;
  var agora = getTime();
  if (codigo === ultimoQR && agora - instanteQR < 2) return;
  ultimoQR = codigo; instanteQR = agora;
  sequencia++;
  pendente = { id: boot + '_' + sequencia, resultado: null };
  mudar('PROCESSANDO');
  if (!mqttPronto) {
    pendente.resultado = { approved: false, message: 'Sem conexao MQTT' };
    return;
  }
  enviar('validar', { id: pendente.id, code: codigo });
}

function receberResultado(pub) {
  if (pub.topic !== prefixo + '/resultado' || pub.retain || estado !== 'PROCESSANDO' || !pendente) return;
  try {
    var resultado = JSON.parse(pub.message);
    if (resultado.id !== pendente.id || typeof resultado.approved !== 'boolean') return;
    if (pendente.resultado === null) pendente.resultado = resultado;
  } catch (e) { console.log('Resposta MQTT invalida'); }
}

function atualizar() {
  var tempo = (getTime() - desde) * 1000, brilho = 0;
  if (estado === 'NORMAL') brilho = presenca ? 1 : 0;
  else if (estado === 'PROCESSANDO') {
    brilho = (1 - Math.cos(tempo * Math.PI / 1200)) / 2;
    if (tempo >= CFG.TEMPO_PROCESSANDO && pendente.resultado !== null) {
      if (pendente.resultado.approved === true) mudar('LIBERADO');
      else negar(pendente.resultado.message || 'Ingresso recusado');
    } else if (tempo >= CFG.TEMPO_RESPOSTA) negar('Backend sem resposta');
  } else if (estado === 'LIBERADO') brilho = Math.floor(tempo / 450) % 2 === 0 ? 1 : 0;
  else if (estado === 'FECHADO') {
    brilho = Math.floor(tempo / 100) % 2 === 0 ? 1 : 0;
    if (tempo >= CFG.TEMPO_FECHADO) mudar('NORMAL');
  } else if (estado === 'NEGADO' && tempo >= CFG.TEMPO_NEGADO) mudar('NORMAL');
  if (estado === 'NEGADO') brilho = 0;
  // analogWrite usa 0 a 1 no Espruino; não 0 a 255.
  analogWrite(CFG.LED, brilho, { freq: 500 });
}

function amostra(indice, distancia) {
  if (indice === 0) {
    var nova = distancia <= CFG.DIST_PRESENCA;
    if (nova !== presenca) { presenca = nova; publicarEstado(); }
    return;
  }
  if (estado !== 'LIBERADO') return;
  // Precisa observar sensor 2 livre DEPOIS da liberação e só então ocupado.
  // Duas medidas próximas evitam disparar com um único eco espúrio.
  if (distancia > CFG.DIST_PASSAGEM) { armado = true; perto2 = 0; }
  else if (armado) {
    perto2++;
    if (perto2 >= 2) {
      enviar('evento', { event: 'PASSAGEM', id: pendente.id });
      mudar('FECHADO');
    }
  }
}
function instalarSensor(indice, trigger, echo) {
  var sensor = { trigger: trigger, echo: echo, espera: false, inicio: 0, subida: 0, recebeu: false };
  sensores.push(sensor);
  pinMode(trigger, 'output'); pinMode(echo, 'input'); digitalWrite(trigger, 0);
  setWatch(function(info) {
    if (!sensor.espera) return;
    if (info.state) sensor.subida = info.time;
    else if (sensor.subida) {
      var duracao = info.time - sensor.subida;
      sensor.espera = false;
      // Ecos inválidos não são tratados como leitura confirmada de área livre.
      if (duracao > 0.0001 && duracao < 0.025) {
        sensor.recebeu = true;
        amostra(indice, duracao * 17000);
      }
    }
  }, echo, { edge: 'both', repeat: true });
}
function medir() {
  // Alterna os sensores para reduzir interferência entre seus ecos.
  var sensor = sensores[proximoSensor];
  proximoSensor = 1 - proximoSensor;
  sensor.espera = true; sensor.subida = 0; sensor.recebeu = false; sensor.inicio = getTime();
  digitalPulse(sensor.trigger, 1, 0.01); // Pulso de 10 microssegundos.
  setTimeout(function() {
    sensor.espera = false;
    // Sem eco dentro do alcance: área sem pessoa. Só um eco próximo válido
    // poderá confirmar a passagem, depois de duas medidas consecutivas.
    if (!sensor.recebeu) amostra(sensor === sensores[0] ? 0 : 1, 999);
  }, 35);
}

function finalizarQR() {
  if (timerQR !== null) clearTimeout(timerQR);
  timerQR = null;
  if (bufferQR) { var codigo = bufferQR; bufferQR = ''; lerQR(codigo); }
}
function iniciarLeitor() {
  if (CFG.QR_MODULO_ORIGINAL) {
    // Nome dinâmico evita o IDE tentar baixar um módulo particular quando
    // o leitor UART padrão está selecionado. Carregue seu módulo no IDE.
    try { require(CFG.QR_MODULO_NOME).connect().on('data', function(data) { lerQR(data); }); }
    catch (e) { console.log('Modulo qrcode.js nao encontrado. Use UART ou instale seu modulo original.'); }
    return;
  }
  Serial2.setup(CFG.QR_BAUD, { rx: CFG.QR_RX, tx: CFG.QR_TX });
  Serial2.on('data', function(data) {
    for (var i = 0; i < data.length; i++) {
      var caractere = data.charAt(i);
      if (caractere === '\r' || caractere === '\n') finalizarQR();
      else {
        bufferQR += caractere;
        if (bufferQR.length > 2048) bufferQR = '';
      }
    }
    if (timerQR !== null) clearTimeout(timerQR);
    timerQR = setTimeout(finalizarQR, 80);
  });
}
function conectarMqtt() {
  if (mqttPronto || conectandoMqtt) return;
  conectandoMqtt = true; inicioMqtt = getTime();
  tentativaMqtt = getTime();
  try { mqtt.connect(); } catch (e) { conectandoMqtt = false; }
}
function conectarWifi() {
  conectandoWifi = true; tentativaWifi = getTime();
  wifi.connect(CFG.WIFI_SSID, { password: CFG.WIFI_PASS }, function(error) {
    conectandoWifi = false;
    if (!error) conectarMqtt();
  });
}

// onInit reconecta a rede depois de usar save() no console Espruino.
// Os intervalos e watches criados abaixo são preservados pelo save().
function onInit() {
  boot = 'esp32_' + Math.floor(Math.random() * 0xFFFFFF).toString(16) + Math.floor(Math.random() * 0xFFFFFF).toString(16);
  sequencia = 0; mqttPronto = false; conectandoMqtt = false; conectandoWifi = false;
  pendente = null; presenca = false; armado = false; bufferQR = '';
  if (!CFG.QR_MODULO_ORIGINAL) Serial2.setup(CFG.QR_BAUD, { rx: CFG.QR_RX, tx: CFG.QR_TX });
  digitalWrite(CFG.LED_POWER, 1); analogWrite(CFG.LED, 0, { freq: 500 });
  if (CFG.LCD_ATIVO) {
    try { I2C1.setup({ sda: CFG.LCD_SDA, scl: CFG.LCD_SCL }); lcd = require('HD44780').connectI2C(I2C1, CFG.LCD_ADDRESS); }
    catch (e) { lcd = null; console.log('Display indisponivel: ' + e); }
  }
  wifi = require('Wifi');
  mqtt = require('MQTT').create(CFG.MQTT_BROKER, { port: CFG.MQTT_PORT,
    client_id: CFG.DEVICE_ID, username: CFG.MQTT_USER, password: CFG.MQTT_PASS, keep_alive: 30 });
  mqtt.on('connected', function() { conectandoMqtt = false; mqtt.subscribe(prefixo + '/resultado', { qos: 1 }); });
  mqtt.on('subscribed', function() { mqttPronto = true; console.log('MQTT pronto - ' + CFG.LOCATION_NAME + ' (' + CFG.LOCATION_ID + ')'); publicarEstado(); });
  mqtt.on('publish', receberResultado);
  mqtt.on('disconnected', function() { mqttPronto = false; conectandoMqtt = false; tentativaMqtt = getTime(); });
  mqtt.on('error', function() { mqttPronto = false; conectandoMqtt = false; tentativaMqtt = getTime(); });
  mudar('NORMAL');
  conectarWifi();
}

pinMode(CFG.LED_POWER, 'output'); pinMode(CFG.LED, 'output');
instalarSensor(0, CFG.US1_TRIGGER, CFG.US1_ECHO);
instalarSensor(1, CFG.US2_TRIGGER, CFG.US2_ECHO);
iniciarLeitor();
setInterval(atualizar, 50);
setInterval(medir, 120);
setInterval(publicarEstado, 3000);
setInterval(function() {
  if (!wifi) return;
  var agora = getTime(), conectado = wifi.getStatus().station === 'connected';
  if (!conectado) {
    mqttPronto = false;
    if (agora - tentativaWifi > 10) conectarWifi();
  } else {
    if (conectandoMqtt && agora - inicioMqtt > 12) { mqtt.disconnect(); conectandoMqtt = false; }
    if (!mqttPronto && !conectandoMqtt && agora - tentativaMqtt > 3) conectarMqtt();
  }
}, 3000);
onInit();
