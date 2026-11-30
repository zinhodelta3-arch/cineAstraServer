# CineAstra — IoT integrado ao backend

A ponte e os modelos do firmware ficam em `backend/src/iot`.
Para a escola, copie `escola/esp32.example.js` para `escola/esp32.js` e
preencha o Wi-Fi e a credencial MQTT privada do leitor. Para uso local,
copie `esp32-cineastra.example.js` para `esp32-cineastra.js` e preencha a
rede e as credenciais desse ambiente. As cópias preenchidas são ignoradas pelo Git.

## 1. Portaria automática com o servidor CineAstra

Configure uma vez as variáveis abaixo no ambiente **do backend**. Depois,
inicie o CineAstra e ligue a placa. A ponte MQTT sobe junto com a API e
registra ingressos inteiros da unidade configurada, sem login de funcionário.

| Variável | Configuração |
| --- | --- |
| `IOT_BRIDGE_ENABLED` | `true` para ativar |
| `IOT_LOCATION_ID` | ID da unidade ativa no próprio banco, se preferir configurar por ID |
| `IOT_LOCATION_NAME`, `IOT_LOCATION_CITY` e `IOT_LOCATION_STATE` | Nome, município e UF do cadastro, para o backend localizar o ID durante a inicialização |
| `IOT_DEVICE_ID` | Mesmo `DEVICE_ID` do ESP32. O padrão é `ESP32_CINEMA` |
| `MQTT_EMBUTIDO` | `true` para iniciar o broker junto com a API |
| `MQTT_PORT` | Porta do broker. O padrão é `1883` |
| `MQTT_USER` e `MQTT_PASSWORD` | Mesmas credenciais privadas do ESP32. A senha deve ter pelo menos 16 bytes |

Na escola, use os valores de `escola/.env.example` no ambiente do backend.
O exemplo localiza **CineAstra Shopping ABC**, **Santo André**, **SP** pelo
cadastro ativo do banco da escola. Deixe `IOT_LOCATION_ID` vazio ao usar esses
três campos. Se a unidade estiver cadastrada com outro nome, use o nome que
consta no banco. A inicialização exige uma única correspondência ativa.
Se o broker externo estiver em outro endereço, ajuste `MQTT_URL` no backend
e `MQTT_BROKER` no firmware. Preencha as credenciais da ponte e do leitor
com as credenciais emitidas pelo broker, separadamente.

No Docker, o broker embutido precisa ter a porta MQTT acessível ao ESP32.
Se o deploy só publica a porta HTTP, use um broker da rede com
`MQTT_EMBUTIDO=false`, `MQTT_URL` e credenciais próprias da ponte em
`MQTT_BRIDGE_USER` e `MQTT_BRIDGE_PASSWORD`. Nesse broker, autorize o ESP32
a publicar apenas `validar`, `estado` e `evento` sob seu prefixo e a assinar
`resultado`. Autorize a ponte a assinar `validar` e publicar `resultado`.
Bloqueie publicações retidas nesses tópicos. O broker embutido já aplica esse
controle. Mantenha a porta em uma rede privada, com TLS no broker externo
quando ele estiver acessível fora da rede local.

Meia-entrada precisa de conferência no atendimento autenticado da equipe.
A retirada de produtos, ingressos de outras unidades e ingressos já usados
são recusados pelo modo automático. A entrada aceita aparece na presença
da sessão e na auditoria como `TICKET.IOT_CONSUMED`.

### Prévia opcional para diagnóstico e operação manual

Use o procedimento a seguir caso queira abrir a ponte legada com interface
local. Se usar o mesmo broker embutido, rode um modo por vez.

É necessário Node.js 22.12 ou superior e o backend/banco existentes funcionando.

1. Inicie seu backend normalmente, como você já faz.
2. Abra `backend/src/iot/iniciar.bat`. Na primeira execução, ele cria `iot/.env`
   a partir do exemplo e instala as dependências de Node desta pasta.
3. Abra **http://localhost:8787/previa.html**.
4. Se o backend usa outra porta/endereço, altere `BACKEND_URL` em `iot/.env`
   e reinicie o programa. O padrão é `http://127.0.0.1:8080`, sem `/api` ao final.
5. Em **Backend real**, entre com e-mail e senha de ADMIN, SUPERVISOR ou
   COLABORADOR. O backend continua verificando o vínculo do funcionário com o
   cinema/equipe. Uma conta de CLIENTE não opera a portaria.

Também pode usar o terminal dentro de `backend/src/iot`:

```powershell
Copy-Item .env.example .env
npm ci
npm start
```

O `iniciar.bat` é o atalho do modo manual no Windows.

## 2. Carregar no ESP32 pelo Espruino

Abra `esp32-cineastra.js` na extensão/IDE Espruino e ajuste o objeto `CFG`:

- `WIFI_SSID` e `WIFI_PASS`: sua rede Wi-Fi.
- `MQTT_BROKER`: IPv4 do **computador que está executando iniciar.bat**.
  Para este teste, o IPv4 da Ethernet do PC é `192.168.0.25`. Troque se o PC tiver outro IP.
  Veja o IPv4 usando `ipconfig` no Windows. No ESP32, não use `localhost`.
- `MQTT_USER` e `MQTT_PASS`: iguais a `MQTT_USER` e `MQTT_PASSWORD` em `iot/.env`.
  Troque a senha de exemplo nos dois lugares antes de usar fora da demonstração.
- `LCD_ADDRESS`: normalmente `0x27`; displays PCF8574AT podem usar `0x3F`.

Envie o código ao ESP32 usando a extensão Espruino que você já utiliza.
Para gravar no modo que preserva a memória do Espruino, use `save()` pelo console
depois do envio; `onInit()` reconecta a rede e restaura o estado normal no boot.
O firmware do ESP32 deve ser Espruino, compatível com os módulos `Wifi`, `MQTT`
e `HD44780`. Não cole este JavaScript no Arduino IDE.

O broker MQTT já está incluído e inicia no PC na porta TCP 1883.
PC e ESP32 precisam alcançar um ao outro pela rede; no Windows, permita o Node
na rede privada se o firewall perguntar. O display funciona mesmo sem rede;
sem validação do backend, nenhum acesso é liberado.

Se você já usa um broker separado, ajuste em `iot/.env`:

```dotenv
MQTT_EMBUTIDO=false
MQTT_URL=mqtt://IP-DO-BROKER:1883
MQTT_USER=cineastra
MQTT_PASSWORD=sua-senha-do-broker
```

No ESP32, use o endereço e as mesmas credenciais desse broker. Não inicie dois
brokers na mesma porta do mesmo PC. `EADDRINUSE` indica porta ocupada.

## 3. Pinos e leitor

| Componente | Pino no ESP32 |
| --- | --- |
| LED vermelho | GPIO 14 |
| LED de alimentação da placa | GPIO 2, aceso fixo |
| Sensor 1: TRIG / ECHO | GPIO 19 / GPIO 18 |
| Sensor 2: TRIG / ECHO | GPIO 23 / GPIO 13 |
| LCD I2C: SDA / SCL | GPIO 21 / GPIO 22 |
| Leitor UART: TX do leitor → RX do ESP | GPIO 16 |
| Leitor UART: RX do leitor ← TX do ESP | GPIO 17 |

O código usa `D14`, `D19`, etc., que são os nomes de pino do Espruino para esses
GPIOs. Há um LED vermelho de sinalização; o LED de alimentação é o da placa.

O modelo do leitor não foi identificado no material enviado. Estão disponíveis
duas formas de leitura:

- **Padrão: UART TTL**, usando Serial2 a 9600 baud. O firmware junta fragmentos
  e finaliza a leitura em CR/LF ou depois de 80 ms de silêncio. Ajuste baud e
  pinos conforme o leitor. Um leitor USB de teclado não se conecta diretamente
  a este adaptador UART.
- **Seu módulo original `qrcode.js`**: defina `QR_MODULO_ORIGINAL: true`.
  Nesse modo, usa a interface `.connect().on('data', ...)` do seu exemplo,
  com o nome `qrcode.js` configurado em `QR_MODULO_NOME`. Carregue esse módulo
  na placa pelo seu IDE antes do uso; a implementação original dele não
  estava no anexo. O nome é dinâmico para não atrapalhar o envio quando você
  usa o leitor UART padrão.

Sem leitor, você consegue testar pelo console Espruino:

```javascript
lerQR('COLE_AQUI_O_CODIGO_REAL_DO_INGRESSO');
```

Use o conteúdo do QR exibido em **Minhas compras → Ver ingressos**, após o
pagamento. O código real tem 43 caracteres. Um ID como `123` ou o número do
pedido não é um código de ingresso. Não há aprovação simulada no ESP32.

Use resistor no LED. Se o ECHO do seu ultrassônico for de 5 V (como no HC-SR04),
reduza para 3,3 V com divisor de tensão ou conversor antes de ligar ao ESP32.
Mantenha GND comum entre os componentes e observe a tensão do leitor/display.

## 4. Funcionamento

| Estado | Display | LED vermelho |
| --- | --- | --- |
| Normal | Bem-vindo | Aceso com presença no sensor 1; apagado sem presença |
| Processando | Processando | Pulsa suavemente por pelo menos 5 segundos |
| Liberado | Acesso liberado | Pisca até o sensor 2 confirmar passagem |
| Negado | Acesso negado | Apagado por 3 segundos, mesmo com presença |
| Passagem concluída | Catraca fechada | Pisca rapidamente por 3 segundos |

- O processamento usa intervalos e temporizadores, sem espera bloqueante.
- Se a resposta demorar mais que 5 segundos, continua processando até recebê-la;
  após 12 segundos sem resposta, nega o acesso.
- Outra leitura é ignorada durante processamento, liberação, recusa e passagem.
- O sensor 1 não apaga o LED durante a liberação.
- O sensor 2 precisa observar a área livre após a liberação e depois duas
  medidas próximas consecutivas. Posicione-o depois do ponto de leitura.
- Após a passagem/recusa, volta automaticamente ao estado normal.
- Não há motor, botão, repouso, LED RGB nem simulação de LED azul.
- “Catraca fechada” é a mensagem pedida; não aciona nenhum mecanismo físico.

## 5. Integração com pedidos ativos e ingressos

Inspeção feita no repositório `zinhodelta3-arch/cineAstraServer`, branch `main`,
commit `5a0ce00a1fe0e8af7faa0baef301be7f99d12f20`.

| Arquivo existente no projeto | Relação com esta integração |
| --- | --- |
| `backend/src/routes/orderRoutes.js` | Listagem e situação dos pedidos do cliente |
| `backend/src/services/orderService.js` | Situação financeira e operacional dos pedidos |
| `backend/src/services/orderOperationalStatus.js` | Agendado, atrasado, participando e finalizado |
| `backend/src/services/checkoutService.js` | Reserva e confirmação do checkout |
| `backend/src/routes/ticketRoutes.js` | Rotas de validação, consumo e consulta de ingressos |
| `backend/src/controllers/ticketController.js` | Encaminha código e funcionário aos serviços |
| `backend/src/services/ticketService.js` | Regras de entrada, validade, consumo e meia-entrada |
| `backend/src/models/ticketModel.js` | Consulta de tickets, pedidos, itens e passagens no banco |
| `backend/src/validators/ticketValidators.js` | Formato do código e tipos de comprovante aceitos |
| `frontend/src/components/purchases/order-details.jsx` | QR do site gerado com `ticket.code` |

A ponte usa:

1. `POST /api/auth/login`, com `profile: EQUIPE`, ou um accessToken existente.
2. `GET /api/users/me`, para conferir o perfil ativo do funcionário.
3. `POST /api/tickets/validate`, com `{ code }`.
4. `POST /api/tickets/consume`, com `{ code }` e comprovante quando necessário.

O backend cruza o código do ticket com seu item, pedido e sessão, mantém os
limites de acesso do funcionário e confere se o ingresso pode ser usado.
A ponte aceita apenas `INGRESSO_SESSAO`; QR de bomboniere/streaming não libera
a entrada. Ticket usado, cancelado, expirado, pedido não elegível ou falha de
autenticação resulta em recusa. Reentrada exige o procedimento próprio do
atendimento existente e não é feita automaticamente por este código.

**Não precisa informar número de sessão:** a portaria é geral e usa a sessão
do próprio ingresso. Colaboradores/supervisores continuam sujeitos às
permissões de unidade/equipe verificadas pelo backend.

**O ingresso é consumido antes de liberar**, na transação já existente do
backend. Isso impede duas liberações concorrentes com o mesmo ticket. A
passagem posterior do sensor 2 confirma o fluxo físico, mas não é uma saída
de sessão e não chama `/api/tickets/exit`.

Se a rede cair depois de o backend consumir o ingresso, a entrega da resposta
pode falhar e a placa pode negar por timeout. Se alguém não passar após a
liberação, o ticket também permanece utilizado. Nesses casos, confira a
presença no atendimento do CineAstra; não há estorno automático nem tentativa
automática de usar o ticket novamente. O backend atual não possui uma etapa
de reserva de entrada que permita eliminar essa janela entre os dois sistemas.

## 6. Meia-entrada no modo manual

Na prévia, em **Backend real**, confira o documento e selecione CIE, PCD,
ID Jovem ou Idoso. Clique **Autorizar uma leitura** antes de ler o QR.
A autorização vale para a próxima tentativa, por até 30 segundos. O código
não confirma documentos automaticamente e só envia a prova quando o backend
identifica meia-entrada. Pode usar tanto com leitura física quanto teste manual.

O token do funcionário fica em memória no PC e não vai para o ESP32 ou MQTT.
A senha de login não é salva. Ao reiniciar a ponte, entre novamente. Se preferir,
`BACKEND_TOKEN` pode ser definido no `.env` local; ele deve ser um accessToken
válido, nunca o `JWT_SECRET`. Não publique seu `.env` no Git.
Contas com CAPTCHA/2FA ativo podem exigir concluir o login no site e colar o
accessToken válido na opção específica da prévia.

## 7. Prévia

- Abra `previa.html` diretamente para ver a demonstração sem instalar nada.
- O modo **Demonstração** não chama o backend nem altera ingressos.
- O modo **Backend real** só funciona pelo endereço da ponte local.
- **Validar e registrar entrada** é um teste manual real: consome o ticket,
  e os botões de sensores continuam sendo uma simulação visual no navegador.
- As leituras do leitor do ESP32 usam o mesmo backend via MQTT. O estado
  físico e os eventos aparecem na parte inferior do painel real.
- A prévia não controla os pinos e não mede sensores físicos pelo navegador.

Tópicos usados, todos sem mensagens retidas de liberação:

| Tópico | Sentido |
| --- | --- |
| `cinema/ESP32_CINEMA/validar` | ESP32 → ponte, ID da tentativa e código |
| `cinema/ESP32_CINEMA/resultado` | Ponte → ESP32, mesmo ID e resultado |
| `cinema/ESP32_CINEMA/estado` | ESP32 → ponte, estado e presença |
| `cinema/ESP32_CINEMA/evento` | ESP32 → ponte, passagem confirmada |

O ID enviado no MQTT identifica **uma tentativa de leitura**. Não é número
de sessão nem ID de pedido. Reentregas da mesma tentativa são deduplicadas
por 2 minutos na ponte. Na placa, só é aceita resposta da tentativa pendente.

## 8. Verificação e limites

Execute `npm test` dentro de `backend/src/iot`.
Foram verificados 21 casos, incluindo o fluxo em uma simulação de Espruino,
requisições HTTP contra um backend de teste e troca MQTT com o broker real
embutido. O contrato foi conferido com os arquivos do repositório acima.

O banco real, a placa física e o modelo do leitor não estavam conectados a
este ambiente. A instalação final exige confirmar sua URL, Wi-Fi, IP, pinos,
endereço do LCD e interface do leitor. A prévia foi verificada como HTML e
JavaScript; a inspeção visual em navegador não estava disponível neste ambiente.

Se aparecer 401, entre novamente. Se aparecer 403, confira perfil e vínculo
do funcionário com o local/sessão. Se o código for recusado, confirme que
copiou o QR individual do ingresso pago e que ele ainda está disponível.

Referências técnicas:

- https://github.com/zinhodelta3-arch/cineAstraServer/tree/5a0ce00a1fe0e8af7faa0baef301be7f99d12f20/backend/src
- https://www.espruino.com/HD44780
- https://github.com/espruino/EspruinoDocs/blob/master/modules/MQTT.js
