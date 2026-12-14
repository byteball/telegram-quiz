const Telegraf = require('telegraf');
const RedisSession = require('telegraf-session-redis');
const {quiz, start} = require('./quiz');
const conf = require('ocore/conf.js');

const REDIS_RETRY_DELAY = 5000;
const REDIS_MAX_RETRIES = 10;

const bot = new Telegraf(conf.botTelegramToken);
const session = new RedisSession({
	store: {
		host: conf.botRedisSessionHost,
		port: conf.botRedisSessionPort,
		// attempt resets after each successful connection
		retry_strategy: ({attempt}) => {
			if (attempt > REDIS_MAX_RETRIES) {
				console.error(`Redis reconnect failed after ${REDIS_MAX_RETRIES} attempts, exiting`);
				process.exit(1);
			}
			return REDIS_RETRY_DELAY;
		},
	}
});

session.client.connect_timeout = Infinity;
session.client.on('error', err => console.error('Redis session error:', err));

bot.use(session.middleware());
bot.catch(err => {
	if (err.code === 'UNCERTAIN_STATE') {
		console.error('Redis session command interrupted:', err);
		return;
	}
	throw err;
});
bot.start(start);
bot.on('callback_query', quiz);

module.exports = bot;
