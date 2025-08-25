const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const {faker} = require('@faker-js/faker');
const path = require('path');
const { count } = require('console');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const MONGODB_URI = process.env.MONGODB_URI;

console.log('MONGODB_URI:', process.env.MONGODB_URI);

mongoose.connect(MONGODB_URI).then( async () => {
    console.log('Connected to MongoDB for Seeding!');
    await seedDatabase();
}).catch((err) => {
    console.error('MongoDB connection error:', err);
});

async function seedDatabase() {
    try {
        await Lead.deleteMany({});
        console.log('Deleted all leads!');
        const leads = [];
        for (let i = 0; i < 1000; i++) {
            leads.push({
                first_name: faker.person.firstName(),
                last_name: faker.person.lastName(),
                email: faker.internet.email(),
                phone: faker.phone.number(),
                company: faker.company.name(),
                city: faker.location.city(),
                state: faker.location.state(),
                source: faker.helpers.arrayElement(["website", "facebook_ads", "google_ads", "referral", "events", "other"]),
                status: faker.helpers.arrayElement(["new", "contacted", "qualified", "lost", "won"]),
                score: faker.number.int({ min: 0, max: 100 }),
                lead_value: faker.number.float({ min: 1000, max: 10000, precision: 0.01 }),
                last_activity_at: faker.date.recent(),
                is_qualified: faker.datatype.boolean(),
            });
        }
        await Lead.insertMany(leads);
        console.log('Inserted Leads into the Database!');
    } catch (err) {
        console.error('Seeding error:', err);
    } finally {
        mongoose.disconnect();
    }
}
