const app = require('./app');
const connectDB = require('./config/db');
const { port, jwtSecret } = require('./config/env');

(async () => {
  try {
    if (!jwtSecret) throw new Error('JWT_SECRET is not defined');
    await connectDB();
    app.listen(port, () => console.log(`API running on http://localhost:${port}`));
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
})();