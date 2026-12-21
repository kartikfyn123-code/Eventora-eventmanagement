const dotenv = require('dotenv');
dotenv.config();

const sequelize = require('./config/database');
const { User, Event, Booking, OTP } = require('./models');
const bcrypt = require('bcryptjs');

const users = [
    { name: 'Admin User', email: 'admin@eventora.com', password: 'password123', role: 'admin' },
    { name: 'Demo User', email: 'user@eventora.com', password: 'password123', role: 'user' },
    { name: 'Alice Smith', email: 'alice@eventora.com', password: 'password123', role: 'user' },
    { name: 'Bob Johnson', email: 'bob@eventora.com', password: 'password123', role: 'user' },
    { name: 'Charlie Dave', email: 'charlie@eventora.com', password: 'password123', role: 'user' },
    { name: 'Diana Prince', email: 'diana@eventora.com', password: 'password123', role: 'user' },
    { name: 'Ethan Hunt', email: 'ethan@eventora.com', password: 'password123', role: 'user' },
    { name: 'Fiona Gallagher', email: 'fiona@eventora.com', password: 'password123', role: 'user' },
    { name: 'George Miller', email: 'george@eventora.com', password: 'password123', role: 'user' },
    { name: 'Hannah Montana', email: 'hannah@eventora.com', password: 'password123', role: 'user' }
];

const events = [
    {
        title: 'React & Node.js Developer Retreat',
        description: 'Join us for a 3-day deep dive into modern full-stack web development. Perfect for developers looking to take their skills to the next level.',
        date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        location: 'Silicon Valley Innovation Center, CA',
        category: 'Technology',
        totalSeats: 200,
        ticketPrice: 0,
        image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800'
    },
    {
        title: 'Neon Nights EDM Festival',
        description: 'Experience an unforgettable night of EDM, techno, and dazzling light shows with top DJs from around the globe.',
        date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        location: 'Grand Arena, New York',
        category: 'Music',
        totalSeats: 500,
        ticketPrice: 1500,
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800'
    },
    {
        title: 'Global Leaders Business Summit',
        description: 'A premium gathering of CEOs, founders, and investors discussing the future of global commerce and AI integration.',
        date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        location: 'The Ritz-Carlton, London',
        category: 'Business',
        totalSeats: 150,
        ticketPrice: 5000,
        image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&q=80&w=800'
    },
    {
        title: 'Modern Art Expo 2024',
        description: 'Discover breathtaking contemporary and modern arts from underground and trending artists this season.',
        date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        location: 'Downtown Art Museum',
        category: 'Art',
        totalSeats: 300,
        ticketPrice: 200,
        image: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?auto=format&fit=crop&q=80&w=800'
    },
    {
        title: 'Startup Pitch & Pitch Competition',
        description: 'Watch 25 startups pitch for 1 million dollars in seed funding. Great networking for entrepreneurs and angel investors.',
        date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        location: 'Convention Center, Miami',
        category: 'Business',
        totalSeats: 250,
        ticketPrice: 100,
        image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=800'
    },
    {
        title: 'Cloud Computing Architecture Seminar',
        description: 'A purely technical breakdown of scalable cloud solutions, multi-region routing, and serverless compute processing.',
        date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
        location: 'Tech Hub, Seattle',
        category: 'Technology',
        totalSeats: 100,
        ticketPrice: 600,
        image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800'
    }
];

const seedDatabase = async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync();
        await sequelize.transaction(async (transaction) => {
            await Booking.destroy({ where: {}, transaction });
            await OTP.destroy({ where: {}, transaction });
            await Event.destroy({ where: {}, transaction });
            await User.destroy({ where: {}, transaction });

            const hashedUsers = await Promise.all(users.map(async (user) => ({
                ...user,
                password: await bcrypt.hash(user.password, 10),
                isVerified: true
            })));
            const createdUsers = await User.bulkCreate(hashedUsers, { transaction });
            const adminUser = createdUsers.find((user) => user.role === 'admin');
            const normalUsers = createdUsers.filter((user) => user.role === 'user');

            const createdEvents = await Event.bulkCreate(events.map((event) => ({
                ...event,
                availableSeats: event.totalSeats,
                createdBy: adminUser.id
            })), { transaction });

            const bookings = [];
            for (const event of createdEvents) {
                const shuffledUsers = [...normalUsers].sort(() => Math.random() - 0.5);
                const selectedUsers = shuffledUsers.slice(0, Math.floor(Math.random() * 4) + 3);

                for (const user of selectedUsers) {
                    const statuses = ['pending', 'confirmed', 'cancelled'];
                    const status = statuses[Math.floor(Math.random() * statuses.length)];
                    let paymentStatus = 'not_paid';
                    if (status === 'confirmed' && Number(event.ticketPrice) > 0) {
                        paymentStatus = Math.random() > 0.1 ? 'paid' : 'not_paid';
                    } else if (Number(event.ticketPrice) === 0) {
                        paymentStatus = 'paid';
                    }

                    bookings.push({
                        userId: user.id,
                        eventId: event.id,
                        status,
                        paymentStatus,
                        amount: event.ticketPrice
                    });
                    if (status === 'confirmed') event.availableSeats -= 1;
                }
                await event.save({ transaction });
            }

            await Booking.bulkCreate(bookings, { transaction });
        });

        console.log('MySQL database seeded successfully.');
        console.log('Admin: admin@eventora.com');
        console.log('User:  user@eventora.com');
        console.log('Password for all users: password123');
    } catch (error) {
        console.error('Error seeding MySQL database:', error);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
};

seedDatabase();
