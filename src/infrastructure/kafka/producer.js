const { Kafka, Partitioners } = require('kafkajs');
const {
  KAFKA_BROKERS,
  KAFKA_CLIENT_ID,
} = require('../config/env');

const kafka = new Kafka({
  clientId: KAFKA_CLIENT_ID,
  brokers: KAFKA_BROKERS,
});

const producer = kafka.producer({
  createPartitioner: Partitioners.LegacyPartitioner,
});

let isConnected = false;

async function connectProducer() {
  if (isConnected) return;
  await producer.connect();
  isConnected = true;
}

async function publishEvent({ topic, key, value }) {
  await connectProducer();

  await producer.send({
    topic,
    messages: [
      {
        key: key ? String(key) : undefined,
        value: JSON.stringify(value),
      },
    ],
  });
}

module.exports = {
  connectProducer,
  publishEvent,
};