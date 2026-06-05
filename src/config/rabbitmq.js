const {
  RABBITMQ_URL,
  RABBITMQ_EMAIL_QUEUE = 'email_queue',
} = process.env;

module.exports = {
  url: RABBITMQ_URL,
  queue: RABBITMQ_EMAIL_QUEUE,
  options: {
    heartbeat: 30,
    // reconnection strategy
    reconnectInterval: 5000,
    // safer TLS detection
    ssl: url ? url.startsWith('amqps://') : false,
  },
};