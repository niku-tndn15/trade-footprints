require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  LLM_BASE_URL: process.env.LLM_BASE_URL || 'http://192.168.192.50:4000/v1',
  LLM_API_KEY: process.env.LLM_API_KEY || '',
  LLM_MODEL: process.env.LLM_MODEL || 'gpt-3.5-turbo',
};
