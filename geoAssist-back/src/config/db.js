const mongoose = require('mongoose');
const { mongoUri } = require('./env');

module.exports = async function connectDB() {
  if (!mongoUri) throw new Error('MONGO_URI is not defined');
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected');
};