require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

const SAMPLE_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Anand Charotar Express Hub',
    city: 'Anand',
    pincode: '388421',
    isOperational: true,
  },
  {
    name: 'Surat Diamond City Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Rajkot Saurashtra Maintenance Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();

    await Hub.deleteMany({});
    const createdHubs = await Hub.insertMany(SAMPLE_HUBS);

    console.log(`[SEED] Successfully seeded ${createdHubs.length} hubs:`);
    createdHubs.forEach((hub) => {
      console.log(
        `  - ${hub.name} (${hub.city} - ${hub.pincode}) | operational=${hub.isOperational} | id=${hub._id}`
      );
    });
  } catch (err) {
    console.error(`[SEED] Error seeding hubs: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedHubs();
