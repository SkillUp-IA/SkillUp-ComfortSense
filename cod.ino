#include <WiFi.h>           // Biblioteca para conexão Wi-Fi no ESP32
#include <PubSubClient.h>   // Cliente MQTT
#include "DHT.h"            // Biblioteca do sensor DHT (temperatura/umidade)

// =====================
// CONFIGURAÇÕES GERAIS
// =====================

// Wi-Fi (rede que o ESP32 vai usar)
const char* WIFI_SSID     = "Wokwi-GUEST";   // Nome da rede Wi-Fi
const char* WIFI_PASSWORD = "";              // Senha da rede

// MQTT (broker usado pelo FIWARE / IoT Agent)
const char* MQTT_SERVER   = "20.49.51.86";   // IP do broker MQTT
const int   MQTT_PORT     = 1883;            // Porta MQTT padrão (1883)

// FIWARE / Ultralight
// Formato típico de tópico: /<resource>/<apikey>/<deviceId>/attrs
const char* MQTT_TOPIC     = "/TEF/comfort001/attrs"; // Tópico que o IoT Agent espera
const char* MQTT_CLIENT_ID = "comfort001-esp32";      // ID único deste cliente MQTT

// DHT22 (sensor de temperatura e umidade)
#define DHTPIN  15          // Pino digital do ESP32 ligado ao DATA do DHT22
#define DHTTYPE DHT22       // Tipo do sensor (DHT11, DHT22, etc.)
DHT dht(DHTPIN, DHTTYPE);   // Instância do sensor

// Botão e LED
#define BUTTON_PIN 4        // Pino do botão (conectado ao GND, com INPUT_PULLUP)
#define LED_PIN    2        // LED onboard do ESP32 (indica conforto)

// Objetos globais para Wi-Fi e MQTT
WiFiClient espClient;       // Cliente TCP base
PubSubClient client(espClient); // Cliente MQTT usando o WiFiClient

// Estado do conforto
// 1 = confortável, 0 = desconfortável
int comfortState = 1;
// Último estado lido do botão (para detectar mudança)
int lastButtonState = HIGH;   // Começa em HIGH por causa do INPUT_PULLUP

// Controle de envio periódico
unsigned long lastPublish = 0;                 // Guarda o último momento de envio
const unsigned long PUBLISH_INTERVAL = 30000;  // Intervalo entre envios em ms (30s)

// =====================
// FUNÇÕES AUXILIARES
// =====================

// Conecta ao Wi-Fi e só sai quando estiver conectado
void connectWiFi() {
  Serial.print("Conectando ao WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);                   // Modo estação (cliente)
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);  // Inicia tentativa de conexão

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED) { // Enquanto não conectar...
    delay(500);
    Serial.print(".");
    attempts++;

    // Se passar de ~20 segundos tentando, reinicia o ESP32
    if (attempts > 40) {
      Serial.println("\nFalha ao conectar no WiFi, reiniciando ESP...");
      ESP.restart();
    }
  }

  Serial.println("\nWiFi conectado!");
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());       // Mostra o IP que o ESP32 pegou
}

// Garante que o Wi-Fi continue conectado (reconecta se cair)
void ensureWiFiConnected() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi desconectado, tentando reconectar...");
    connectWiFi();
  }
}

// Conecta ao broker MQTT (e tenta de novo se falhar)
void reconnectMQTT() {
  while (!client.connected()) {
    Serial.print("Conectando ao MQTT... ");
    // Se o broker exigir usuário/senha, colocar em client.connect()
    if (client.connect(MQTT_CLIENT_ID)) {
      Serial.println("conectado!");
    } else {
      Serial.print("falhou, rc=");
      Serial.print(client.state());
      Serial.println(" tentando novamente em 5s...");
      delay(5000);
    }
  }
}

// Lê DHT22 + estado de conforto e envia para o FIWARE via MQTT (Ultralight)
void sendComfortData() {
  // Leitura de temperatura (°C) e umidade (%)
  float temperature = dht.readTemperature();
  float humidity    = dht.readHumidity();

  // Se der problema na leitura, não envia nada
  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("Falha ao ler DHT22, ignorando envio...");
    return;
  }

  // Monta o payload no formato Ultralight 2.0:
  // key|value|key|value...
  // Ex: "comfort|1|temperature|24.50|humidity|50.00"
  char payload[128];
  snprintf(payload, sizeof(payload),
           "comfort|%d|temperature|%.2f|humidity|%.2f",
           comfortState, temperature, humidity);

  Serial.print("Publicando em ");
  Serial.print(MQTT_TOPIC);
  Serial.print(" -> ");
  Serial.println(payload);

  // Publica a mensagem no broker MQTT
  if (client.publish(MQTT_TOPIC, payload)) {
    Serial.println("Dados enviados com sucesso!");
  } else {
    Serial.println("Falha ao publicar payload no MQTT.");
  }
}

// Trata clique no botão (troca de conforto 0/1)
void handleButton() {
  int buttonState = digitalRead(BUTTON_PIN); // Leitura atual do botão

  // Como usamos INPUT_PULLUP:
  // HIGH = solto, LOW = apertado
  // Detectamos a BORDA de descida: HIGH -> LOW
  if (buttonState == LOW && lastButtonState == HIGH) {
    delay(50); // debounce simples para evitar falsos cliques

    // Confere novamente depois do debounce
    if (digitalRead(BUTTON_PIN) == LOW) {
      // Troca o estado de conforto: 1 -> 0, 0 -> 1
      comfortState = 1 - comfortState;

      // Atualiza o LED de acordo com o conforto
      if (comfortState == 1) {
        digitalWrite(LED_PIN, HIGH); // LED aceso = confortável
        Serial.println("Aluno MARCOU: CONFORTÁVEL (comfort = 1)");
      } else {
        digitalWrite(LED_PIN, LOW);  // LED apagado = desconfortável
        Serial.println("Aluno MARCOU: DESCONFORTÁVEL (comfort = 0)");
      }

      // Sempre que o estado muda, já enviamos uma leitura
      sendComfortData();
    }
  }

  // Atualiza o último estado lido do botão
  lastButtonState = buttonState;
}

// Envia dados periodicamente (mesmo se o aluno não apertar o botão)
void handlePeriodicSend() {
  unsigned long now = millis(); // Tempo atual desde que o ESP ligou
  if (now - lastPublish > PUBLISH_INTERVAL) {
    lastPublish = now;
    sendComfortData();
  }
}

// =====================
// SETUP
// =====================

void setup() {
  Serial.begin(115200); // Inicia porta serial para debug
  delay(1000);

  // Configuração dos pinos
  pinMode(BUTTON_PIN, INPUT_PULLUP); // Botão com resistor de pull-up interno
  pinMode(LED_PIN, OUTPUT);          // LED como saída digital

  // Começa inicialmente como “confortável”
  digitalWrite(LED_PIN, HIGH);

  // Inicializa o sensor DHT22
  dht.begin();

  // Conecta no Wi-Fi e no MQTT
  connectWiFi();
  client.setServer(MQTT_SERVER, MQTT_PORT);
  reconnectMQTT();

  // Envia uma primeira leitura logo na inicialização
  sendComfortData();
}

// =====================
// LOOP PRINCIPAL
// =====================

void loop() {
  // Garante que o Wi-Fi continue conectado
  ensureWiFiConnected();

  // Garante que o MQTT continue conectado
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop(); // Mantém a conexão MQTT viva

  // Trata interação do botão
  handleButton();

  // Faz o envio periódico
  handlePeriodicSend();
}