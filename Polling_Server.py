#!/usr/bin/env python3
"""
polling_server.py — ROS2 Node dengan MQTT Bridge
Menangani komunikasi antara ESP32 (MQTT) dan Frontend (ROS2 Web Bridge)
"""

import rclpy
from rclpy.node import Node
from std_msgs.msg import String

import paho.mqtt.client as mqtt
import json
import time

# Konfigurasi Broker
MQTT_BROKER   = "localhost"
MQTT_PORT     = 1883
TOPIC_ANSWER  = "quiz/answer"    
TOPIC_CONTROL = "quiz/control"   
TOPIC_ACK     = "quiz/ack"       
TOPIC_PRESENCE = "quiz/presence" 

class PollingServerNode(Node):
    def __init__(self):
        super().__init__('polling_server_node')

        # Publisher ke ROS2 Topic (/iot/polling_answer)
        self.pub = self.create_publisher(String, '/iot/polling_answer', 10)
        self.quiz_active = True

        # Setup MQTT Client
        self.mqtt = mqtt.Client(protocol=mqtt.MQTTv5)
        self.mqtt.on_connect    = self._on_connect
        self.mqtt.on_message    = self._on_message
        self.mqtt.on_disconnect = self._on_disconnect

        self.mqtt.connect(MQTT_BROKER, MQTT_PORT, keepalive=60)
        self.mqtt.loop_start()

        self.get_logger().info('Polling Server Node aktif & terhubung ke Broker')

    # ── MQTT Callbacks ─────────────────────────────────────────
    def _on_connect(self, client, userdata, flags, rc, props=None):
        if rc == 0:
            self.get_logger().info('Terhubung ke Mosquitto broker')
            client.subscribe(TOPIC_ANSWER)
            client.subscribe(TOPIC_CONTROL)
            client.subscribe(TOPIC_PRESENCE)
        else:
            self.get_logger().error(f'Gagal konek MQTT, kode: {rc}')

    def _on_disconnect(self, client, userdata, rc, props=None):
        self.get_logger().warning('Disconnected dari MQTT broker, reconnecting...')

    def _on_message(self, client, userdata, msg):
        topic   = msg.topic
        payload = msg.payload.decode('utf-8').strip()

        # ── Deteksi Presence ──────────────────────────────────
        if topic == TOPIC_PRESENCE:
            try:
                data = json.loads(payload)
                self.get_logger().info(f"🟢 [DEVICE ONLINE] {data.get('device_id')} siap!")
            except: pass
            return

        # ── Perintah Control (Start/Stop) ─────────────────────
        if topic == TOPIC_CONTROL:
            try:
                data = json.loads(payload)
                self.quiz_active = (data.get('command') == 'start')
                self.get_logger().info(f'QUIZ STATUS: {"AKTIF" if self.quiz_active else "BERHENTI"}')
            except: pass
            return

        # ── Data Jawaban Mahasiswa ───────────────────────────
        if topic == TOPIC_ANSWER:
            try:
                data = json.loads(payload)
                
                # Ekstraksi data untuk log
                dev_id = data.get('device_id', '???')
                nama   = data.get('nama', 'Unknown')
                ans    = data.get('answer', '-')
                rssi   = data.get('rssi', 0)

                if not self.quiz_active:
                    self.mqtt.publish(TOPIC_ACK, json.dumps({"device_id": dev_id, "status": "NACK"}))
                    return

                # Log informatif untuk Dosen/Penguji
                self.get_logger().info(f'📩 [{dev_id}] {nama} | Opsi: {ans} | Sinyal: {rssi} dBm')

                # Publish ke ROS2
                data['server_time'] = time.time()
                ros_msg = String()
                ros_msg.data = json.dumps(data)
                self.pub.publish(ros_msg)

                # Kirim ACK
                self.mqtt.publish(TOPIC_ACK, json.dumps({"device_id": dev_id, "status": "ACK"}))

            except json.JSONDecodeError:
                self.get_logger().error('Payload JSON korup dari ESP32')

    def destroy_node(self):
        self.mqtt.loop_stop()
        self.mqtt.disconnect()
        super().destroy_node()

def main(args=None):
    rclpy.init(args=args)
    node = PollingServerNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()