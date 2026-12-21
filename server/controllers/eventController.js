const { Op } = require('sequelize');
const { Event, User } = require('../models');

const eventResponse = (event) => {
    const data = event.get({ plain: true });
    const creator = data.creator;
    delete data.creator;
    return {
        ...data,
        _id: data.id,
        id: undefined,
        totalSeats: Number(data.totalSeats),
        availableSeats: Number(data.availableSeats),
        ticketPrice: Number(data.ticketPrice),
        createdBy: creator
            ? { _id: creator.id, name: creator.name, email: creator.email }
            : data.createdBy
    };
};

exports.getEvents = async (req, res) => {
    try {
        const where = {};
        if (req.query.category) where.category = req.query.category;
        if (req.query.search) where.title = { [Op.like]: `%${req.query.search}%` };

        const events = await Event.findAll({
            where,
            include: [{ model: User, as: 'creator', attributes: ['id', 'name', 'email'] }]
        });
        res.json(events.map(eventResponse));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id, {
            include: [{ model: User, as: 'creator', attributes: ['id', 'name', 'email'] }]
        });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(eventResponse(event));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, ticketPrice, image } = req.body;
        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            availableSeats: totalSeats,
            ticketPrice: ticketPrice || 0,
            image: image || '',
            createdBy: req.user.id
        });
        res.status(201).json(eventResponse(event));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.updateEvent = async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });

        const allowedFields = [
            'title', 'description', 'date', 'location', 'category',
            'totalSeats', 'availableSeats', 'ticketPrice', 'image'
        ];
        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                event[field] = req.body[field];
            }
        }
        await event.save();
        res.json(eventResponse(event));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByPk(req.params.id);
        if (!event) return res.status(404).json({ message: 'Event not found' });
        await event.destroy();
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
