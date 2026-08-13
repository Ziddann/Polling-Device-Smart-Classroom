
#define BLYNK_TEMPLATE_ID   "TMPL6dIcB8oGT"
#define BLYNK_TEMPLATE_NAME "QUIZ POLLING DEVICE"
#define BLYNK_AUTH_TOKEN    "qwaC_y3nDskuIbr39lrUlU3tPAKkZzoJ"
#define BLYNK_PRINT Serial

#include <WiFi.h>
#include <WiFiManager.h>       
#include <Preferences.h>       
#include <BlynkSimpleEsp32.h>
#include <ArduinoJson.h>
#include <PubSubClient.h>      

// ── Variabel Dinamis MQTT (Dual IP) ───────────────────────────
char mqttBroker1[40] = "192.168.1.32"; // IP Utama
char mqttBroker2[40] = "172.20.10.2";  // IP Cadangan (Failover)
const int mqttPort  = 1883;
const char* topicAnswer = "quiz/answer";   
const char* topicAck    = "quiz/ack";      

// ── Blynk Virtual Pin ─────────────────────────────────────────
#define VPIN_BTN_A          V0
#define VPIN_BTN_B          V1
#define VPIN_BTN_C          V2
#define VPIN_BTN_D          V3
#define VPIN_LED_HIJAU      V4
#define VPIN_LED_MERAH      V5
#define VPIN_STATUS_JAWABAN V6
#define VPIN_STATUS_SERVER  V7

WidgetLED ledHijau(VPIN_LED_HIJAU);
WidgetLED ledMerah(VPIN_LED_MERAH);

Preferences  preferences;
WiFiClient   wifiClient;
PubSubClient mqttClient(wifiClient);
BlynkTimer   timer;

unsigned long lastAnswerTime = 0;
const unsigned long COOLDOWN_MS = 3000; 

// ── Helpers ───────────────────────────────────────────────────
void setStatusJawaban(String msg) {
  Blynk.virtualWrite(VPIN_STATUS_JAWABAN, msg);
  Serial.println("[STATUS] " + msg);
}
void setStatusServer(String msg) {
  Blynk.virtualWrite(VPIN_STATUS_SERVER, msg);
  Serial.println("[SERVER] " + msg);
}

// ── MQTT callback ─────────────────────────────────────────────
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String msg = "";
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  Serial.println("<< MQTT: " + msg);

  StaticJsonDocument<200> doc;
  if (deserializeJson(doc, msg)) return;

  String device = doc["device_id"] | "";
  String status = doc["status"]    | "";

  if (device != "A1B2") return;

  if (status == "ACK")  ackFeedback();
  else if (status == "NACK") nackFeedback();
}

// ── Koneksi MQTT dengan Failover System ───────────────────────
void checkMqttConnection() {
  if (mqttClient.connected()) {
    return; 
  }

  setStatusServer("Mencoba IP Utama...");
  Serial.println("[MQTT] Mencoba IP Utama: " + String(mqttBroker1));
  mqttClient.setServer(mqttBroker1, mqttPort); 

  if (mqttClient.connect("ESP32_A1B2_MAIN")) {
    setStatusServer("CONNECTED (UTAMA)");
    mqttClient.subscribe(topicAck);
    mqttClient.publish("quiz/presence", "{\"device_id\":\"A1B2\", \"status\":\"online\"}");
  } else {
    // Memecahkan masalah single point of failure: Switch ke IP Cadangan
    setStatusServer("Mencoba IP Cadangan...");
    Serial.println("[MQTT] IP Utama gagal! Mencoba IP Cadangan: " + String(mqttBroker2));
    mqttClient.setServer(mqttBroker2, mqttPort); 
    
    if (mqttClient.connect("ESP32_A1B2_BACKUP")) {
      setStatusServer("CONNECTED (BACKUP)");
      mqttClient.subscribe(topicAck);
      mqttClient.publish("quiz/presence", "{\"device_id\":\"A1B2\", \"status\":\"online_backup\"}");
    } else {
      setStatusServer("KEDUA SERVER DOWN!");
      Serial.println("[MQTT] Koneksi ke kedua server gagal.");
      for (int i = 0; i < 3; i++) {
        ledMerah.on();  delay(300);
        ledMerah.off(); delay(300);
      }
    }
  }
}

// ── Kirim jawaban via MQTT ────────────────────────────────────
void kirimJawaban(String jawab) {
  unsigned long timeNow = millis();
  if (timeNow - lastAnswerTime < COOLDOWN_MS) {
    int sisaWaktu = (COOLDOWN_MS - (timeNow - lastAnswerTime)) / 1000 + 1;
    setStatusJawaban("Spam! Tunggu " + String(sisaWaktu) + " detik.");
    ledMerah.on(); delay(150); ledMerah.off();
    return;
  }

  if (!mqttClient.connected()) {
    setStatusJawaban("Server terputus!");
    ledMerah.on(); delay(1000); ledMerah.off();
    checkMqttConnection(); 
    return;
  }

  lastAnswerTime = timeNow;
  setStatusJawaban("Mengirim jawaban " + jawab + "...");

  StaticJsonDocument<400> doc;
  doc["nama"]      = "Muhammad Ziddan Fadillah";
  doc["nim"]       = "064002200025";
  doc["device_id"] = "A1B2";
  doc["answer"]    = jawab;
  doc["timestamp"] = timeNow;
  doc["rssi"]      = WiFi.RSSI(); 

  String jsonStr;
  serializeJson(doc, jsonStr);

  mqttClient.publish(topicAnswer, jsonStr.c_str());
  Serial.println(">> MQTT publish: " + jsonStr);
}

// ── Feedback ──────────────────────────────────────────────────
void ackFeedback() {
  setStatusJawaban("ACK — Jawaban Diterima!");
  ledHijau.on(); delay(1000); ledHijau.off();
  setStatusJawaban("Siap — Tunggu soal berikutnya");
}
void nackFeedback() {
  setStatusJawaban("NACK — Jawaban Ditolak!");
  ledMerah.on(); delay(1000); ledMerah.off();
  setStatusJawaban("Jawaban salah / kuis belum aktif");
}

// ── Blynk button handlers ─────────────────────────────────────
BLYNK_WRITE(VPIN_BTN_A) { if (param.asInt() == 1) kirimJawaban("A"); }
BLYNK_WRITE(VPIN_BTN_B) { if (param.asInt() == 1) kirimJawaban("B"); }
BLYNK_WRITE(VPIN_BTN_C) { if (param.asInt() == 1) kirimJawaban("C"); }
BLYNK_WRITE(VPIN_BTN_D) { if (param.asInt() == 1) kirimJawaban("D"); }

// ── Setup ─────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);

  ledHijau.off();
  ledMerah.off();

  // 1. Tarik IP Broker Utama & Cadangan dari memori EEPROM
  preferences.begin("quiz-app", false);
  String savedBroker1 = preferences.getString("broker1", "192.168.1.32");
  String savedBroker2 = preferences.getString("broker2", "172.20.10.2");
  savedBroker1.toCharArray(mqttBroker1, 40);
  savedBroker2.toCharArray(mqttBroker2, 40);

  // 2. Konfigurasi WiFiManager
  WiFiManager wm;
  
  // Hapus komentar di bawah untuk me-reset pengaturan Wi-Fi jika diperlukan
  // wm.resetSettings();

  // Buat dua kolom input pada captive portal
  WiFiManagerParameter custom_mqtt_server1("server1", "IP Broker UTAMA", mqttBroker1, 40);
  WiFiManagerParameter custom_mqtt_server2("server2", "IP Broker CADANGAN", mqttBroker2, 40);
  wm.addParameter(&custom_mqtt_server1);
  wm.addParameter(&custom_mqtt_server2);

  Serial.println("Mencoba koneksi Wi-Fi...");
  
  if (!wm.autoConnect("QUIZ_DEVICE_SETUP")) {
    Serial.println("Gagal konek Wi-Fi, melakukan restart...");
    delay(3000);
    ESP.restart();
  }

  // 3. Update IP jika ada perubahan dari web portal pengguna
  if (String(custom_mqtt_server1.getValue()) != savedBroker1) {
    strcpy(mqttBroker1, custom_mqtt_server1.getValue());
    preferences.putString("broker1", mqttBroker1);
    Serial.println("IP Utama Diperbarui: " + String(mqttBroker1));
  }
  
  if (String(custom_mqtt_server2.getValue()) != savedBroker2) {
    strcpy(mqttBroker2, custom_mqtt_server2.getValue());
    preferences.putString("broker2", mqttBroker2);
    Serial.println("IP Cadangan Diperbarui: " + String(mqttBroker2));
  }

  Serial.println("Wi-Fi Terhubung! IP ESP32: " + WiFi.localIP().toString());
  
  // 4. Inisiasi Callback MQTT
  mqttClient.setCallback(mqttCallback);

  // 5. Inisiasi Blynk
  Blynk.config(BLYNK_AUTH_TOKEN);
  Blynk.connect();

  timer.setInterval(5000L, checkMqttConnection);
  checkMqttConnection();
}

// ── Loop ──────────────────────────────────────────────────────
void loop() {
  Blynk.run();
  timer.run();
  mqttClient.loop(); 
}