"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateNoteSchema = exports.createNoteSchema = exports.resendOtpSchema = exports.verifyOtpSchema = exports.loginSchema = exports.signupSchema = void 0;
const zod_1 = require("zod");
// User validation schemas
exports.signupSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email format'),
    name: zod_1.z.string().min(2, 'Name must be at least 2 characters'),
    password: zod_1.z.string().min(6, 'Password must be at least 6 characters'),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email format'),
    password: zod_1.z.string().min(1, 'Password is required'),
});
exports.verifyOtpSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email format'),
    otp: zod_1.z.string().length(6, 'OTP must be 6 digits'),
});
exports.resendOtpSchema = zod_1.z.object({
    email: zod_1.z.string().email('Invalid email format'),
});
// Note validation schemas
exports.createNoteSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
    content: zod_1.z.string().min(1, 'Content is required').max(1000, 'Content must be less than 1000 characters'),
});
exports.updateNoteSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters').optional(),
    content: zod_1.z.string().min(1, 'Content is required').max(1000, 'Content must be less than 1000 characters').optional(),
});
//# sourceMappingURL=index.js.map