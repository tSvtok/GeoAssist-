/**
 * Database initialisation script.
 *   npm run seed                              (local)
 *   docker compose exec back npm run seed     (Docker)
 * WARNING: empties the users, secteurs, sites and interventions collections.
 */
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User.model');
const Secteur = require('../models/Secteur.model');
const Site = require('../models/Site.model');
const Intervention = require('../models/Intervention.model');
const { buildSeedData } = require('./seedData');

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed in production');
  }

  await connectDB();
  const data = buildSeedData();

  console.log('Cleaning collections...');
  await Promise.all([User.deleteMany({}), Secteur.deleteMany({}), Site.deleteMany({}), Intervention.deleteMany({})]);

  // make sure 2dsphere + unique indexes exist before inserting
  await Promise.all([User, Secteur, Site, Intervention].map((m) => m.syncIndexes()));

  await Secteur.insertMany(data.secteurs);
  await User.create(data.users);              // create() => password hashing hook runs
  await Site.insertMany(data.sites);
  await Intervention.insertMany(data.interventions);

  console.log('\nSeed completed:');
  console.log(`  ${data.secteurs.length} secteurs, ${data.users.length} users, ${data.sites.length} sites, ${data.interventions.length} interventions`);
  console.log(`\nLogin (password for all accounts: ${data.password})`);
  data.users.forEach((u) => console.log(`  ${u.role.padEnd(10)} ${u.email}`));
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
  