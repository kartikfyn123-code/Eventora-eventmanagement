const { Op } = require('sequelize');
const { User, OTP } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendOTPEmail } = require('../utils/email');

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
const otpExpiry = () => new Date(Date.now() + 5 * 60 * 1000);

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const userResponse = (user) => ({
    _id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user.id, user.role)
});

exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) return res.status(400).json({ message: 'User already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: 'user',
            isVerified: false
        });

        const otp = generateOTP();
        await OTP.destroy({ where: { email, action: 'account_verification' } });
        await OTP.create({ email, otp, action: 'account_verification', expiresAt: otpExpiry() });
        await sendOTPEmail(email, otp, 'account_verification');

        res.status(201).json({
            message: 'OTP sent to email. Please verify.',
            email: user.email
        });
    } catch (error) {
        console.error('Registration failed:', error);
        res.status(500).json({
            message: error.code === 'EMAIL_CONFIGURATION_ERROR' || error.code === 'EMAIL_DELIVERY_ERROR'
                ? 'Account created, but the OTP email could not be sent. Check the email settings in server/.env, then log in to request another OTP.'
                : 'Server Error'
        });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        if (!user.isVerified && user.role !== 'admin') {
            const otp = generateOTP();
            await OTP.destroy({ where: { email: user.email, action: 'account_verification' } });
            await OTP.create({ email: user.email, otp, action: 'account_verification', expiresAt: otpExpiry() });
            await sendOTPEmail(user.email, otp, 'account_verification');
            return res.status(403).json({
                message: 'Account not verified',
                needsVerification: true,
                email: user.email
            });
        }

        res.json(userResponse(user));
    } catch (error) {
        console.error('Login failed:', error);
        res.status(500).json({
            message: error.code === 'EMAIL_CONFIGURATION_ERROR' || error.code === 'EMAIL_DELIVERY_ERROR'
                ? 'OTP email could not be sent. Check the email settings in server/.env and try logging in again.'
                : 'Server Error'
        });
    }
};

exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const validOTP = await OTP.findOne({
            where: {
                email,
                otp,
                action: 'account_verification',
                expiresAt: { [Op.gt]: new Date() }
            }
        });

        if (!validOTP) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(404).json({ message: 'User not found' });

        user.isVerified = true;
        await user.save();
        await validOTP.destroy();

        res.json(userResponse(user));
    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};
