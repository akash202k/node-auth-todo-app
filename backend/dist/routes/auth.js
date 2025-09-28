"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const google_auth_library_1 = require("google-auth-library");
const prisma_1 = require("../utils/prisma");
const jwt_1 = require("../utils/jwt");
const email_1 = require("../utils/email");
const otp_1 = require("../utils/otp");
const validation_1 = require("../middleware/validation");
const types_1 = require("../types");
const router = (0, express_1.Router)();
const googleClient = new google_auth_library_1.OAuth2Client(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET);
// Signup with email and password
router.post('/signup', (0, validation_1.validate)(types_1.signupSchema), async (req, res) => {
    try {
        const { email, name, password } = req.body;
        // Check if user already exists
        const existingUser = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email',
            });
        }
        // Hash password
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        // Generate OTP
        const otp = (0, otp_1.generateOtp)();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        // Create user
        const user = await prisma_1.prisma.user.create({
            data: {
                email,
                name,
                password: hashedPassword,
                otp,
                otpExpiry,
            },
            select: {
                id: true,
                email: true,
                name: true,
                isVerified: true,
            },
        });
        // Send OTP email
        try {
            await (0, email_1.sendOtpEmail)(email, otp);
        }
        catch (emailError) {
            console.warn('Email sending failed:', emailError.message);
            // Continue without failing the signup
        }
        res.status(201).json({
            success: true,
            message: 'User created successfully. Please verify your email.',
            data: { user },
        });
    }
    catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Verify OTP
router.post('/verify-otp', (0, validation_1.validate)(types_1.verifyOtpSchema), async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }
        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email already verified',
            });
        }
        if (!user.otp || !user.otpExpiry) {
            return res.status(400).json({
                success: false,
                message: 'No OTP found. Please request a new one.',
            });
        }
        if ((0, otp_1.isOtpExpired)(user.otpExpiry)) {
            return res.status(400).json({
                success: false,
                message: 'OTP expired. Please request a new one.',
            });
        }
        if (user.otp !== otp) {
            return res.status(400).json({
                success: false,
                message: 'Invalid OTP',
            });
        }
        // Update user as verified
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                otp: null,
                otpExpiry: null,
            },
        });
        // Generate JWT token
        const token = (0, jwt_1.generateToken)({
            userId: user.id,
            email: user.email,
        });
        res.json({
            success: true,
            message: 'Email verified successfully',
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                },
            },
        });
    }
    catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Resend OTP
router.post('/resend-otp', (0, validation_1.validate)(types_1.resendOtpSchema), async (req, res) => {
    try {
        const { email } = req.body;
        const user = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }
        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email already verified',
            });
        }
        // Generate new OTP
        const otp = (0, otp_1.generateOtp)();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        // Update user with new OTP
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                otp,
                otpExpiry,
            },
        });
        // Send OTP email
        try {
            await (0, email_1.sendOtpEmail)(email, otp);
        }
        catch (emailError) {
            console.warn('Email sending failed:', emailError.message);
            // Continue without failing the resend
        }
        res.json({
            success: true,
            message: 'OTP sent successfully',
        });
    }
    catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Login with email and password
router.post('/login', (0, validation_1.validate)(types_1.loginSchema), async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }
        if (!user.password) {
            return res.status(401).json({
                success: false,
                message: 'Please use Google sign-in for this account',
            });
        }
        if (!user.isVerified) {
            return res.status(401).json({
                success: false,
                message: 'Please verify your email first',
            });
        }
        const isPasswordValid = await bcryptjs_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }
        // Generate JWT token
        const token = (0, jwt_1.generateToken)({
            userId: user.id,
            email: user.email,
        });
        res.json({
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                },
            },
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Google OAuth
router.post('/google', async (req, res) => {
    try {
        const { token } = req.body;
        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Google token required',
            });
        }
        let payload;
        try {
            // Try to parse as JSON first (for our new approach)
            const parsedToken = JSON.parse(token);
            if (parsedToken.email) {
                payload = parsedToken;
            }
            else {
                throw new Error('Not a valid JSON token');
            }
        }
        catch (parseError) {
            // Fallback to JWT verification (original approach)
            const ticket = await googleClient.verifyIdToken({
                idToken: token,
                audience: process.env.GOOGLE_CLIENT_ID,
            });
            payload = ticket.getPayload();
            if (!payload) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid Google token',
                });
            }
        }
        const { email, name, sub } = payload;
        const googleId = sub;
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email not provided by Google',
            });
        }
        // Check if user exists
        let user = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (user) {
            // Update user with Google ID if not already set
            if (!user.googleId) {
                user = await prisma_1.prisma.user.update({
                    where: { id: user.id },
                    data: {
                        googleId: googleId,
                        isVerified: true,
                    },
                });
            }
        }
        else {
            // Create new user
            user = await prisma_1.prisma.user.create({
                data: {
                    email,
                    name: name || null,
                    googleId: googleId,
                    isVerified: true,
                },
            });
        }
        // Generate JWT token
        const jwtToken = (0, jwt_1.generateToken)({
            userId: user.id,
            email: user.email,
        });
        res.json({
            success: true,
            message: 'Google authentication successful',
            data: {
                token: jwtToken,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                },
            },
        });
    }
    catch (error) {
        console.error('Google auth error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
// Google OAuth Callback (for authorization code flow)
router.post('/google-callback', async (req, res) => {
    try {
        const { code } = req.body;
        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Authorization code required',
            });
        }
        // Exchange code for tokens
        const { tokens } = await googleClient.getToken({
            code,
            redirect_uri: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/google-callback`,
        });
        googleClient.setCredentials(tokens);
        // Get user info from Google
        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        if (!payload) {
            return res.status(400).json({
                success: false,
                message: 'Invalid Google token',
            });
        }
        const { email, name, sub: googleId } = payload;
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email not provided by Google',
            });
        }
        // Check if user exists
        let user = await prisma_1.prisma.user.findUnique({
            where: { email },
        });
        if (user) {
            // Update user with Google ID if not already set
            if (!user.googleId) {
                user = await prisma_1.prisma.user.update({
                    where: { id: user.id },
                    data: {
                        googleId,
                        isVerified: true,
                    },
                });
            }
        }
        else {
            // Create new user
            user = await prisma_1.prisma.user.create({
                data: {
                    email,
                    name: name || null,
                    googleId,
                    isVerified: true,
                },
            });
        }
        // Generate JWT token
        const jwtToken = (0, jwt_1.generateToken)({
            userId: user.id,
            email: user.email,
        });
        res.json({
            success: true,
            message: 'Google authentication successful',
            data: {
                token: jwtToken,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                },
            },
        });
    }
    catch (error) {
        console.error('Google callback error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
        });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map