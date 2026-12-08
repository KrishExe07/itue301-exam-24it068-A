require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');

/**
 * Creates or updates an agent account directly in MongoDB.
 * Usage: node seed/createAgent.js [email] [password] [name]
 * (Registration API always assigns role: 'customer', so agent accounts are provisioned directly via MongoDB.)
 */
const createAgent = async () => {
  const email = process.argv[2] || 'agent@swiftparcel.in';
  const password = process.argv[3] || 'Agent@1234';
  const name = process.argv[4] || 'SwiftParcel Dispatch Agent';

  try {
    await connectDB();

    const hashedPassword = await bcrypt.hash(password, 10);
    const agent = await Customer.findOneAndUpdate(
      { email: email.toLowerCase().trim() },
      {
        name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log(`[SEED] Agent account ready in MongoDB:`);
    console.log(`  - id: ${agent._id}`);
    console.log(`  - email: ${agent.email}`);
    console.log(`  - role: ${agent.role}`);
  } catch (err) {
    console.error(`[SEED] Error creating agent: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

createAgent();
