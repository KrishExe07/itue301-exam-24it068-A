require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`[SERVER] SwiftParcel API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error(`[SERVER] Failed to start: ${err.message}`);
    process.exit(1);
  }
};

startServer();
