"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isOtpExpired = exports.generateOtp = void 0;
const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};
exports.generateOtp = generateOtp;
const isOtpExpired = (otpExpiry) => {
    return new Date() > otpExpiry;
};
exports.isOtpExpired = isOtpExpired;
//# sourceMappingURL=otp.js.map