import nodemailer from "nodemailer";
import { config } from "../config/config.js";

interface EmailResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

const createEmailTransporter = () =>
    nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        family: 4,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
            user: config.Email.User,
            pass: config.Email.AppPassword.replace(/\s+/g, ""), // strip any spaces from app password
        },
    } as any);

const deliverEmail = async ({
    to,
    subject,
    text,
    html,
    otp,
    label,
}: {
    to: string;
    subject: string;
    text: string;
    html: string;
    otp: number;
    label: string;
}): Promise<EmailResult> => {
    try {
        const resendKey = process.env.RESEND_API_KEY;
        if (resendKey) {
            const res = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${resendKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: process.env.RESEND_FROM || "AspireAI <onboarding@resend.dev>",
                    to: [to],
                    subject,
                    text,
                    html,
                }),
            });
            const data: any = await res.json();
            if (!res.ok) {
                throw new Error(data?.message || `Resend error (${res.status})`);
            }
            console.log(`✉️ ${label} sent via Resend to ${to}: ${data.id}`);
            return { success: true, messageId: data.id };
        }

        if (!config.Email.AppPassword || config.Email.AppPassword.trim() === "") {
            console.warn(`⚠️ [DEV MODE] Email credentials not configured. ${label} OTP for ${to}: ${otp}`);
            return { success: true, messageId: "dev-mock-mode" };
        }

        const transporter = createEmailTransporter();
        const info = await transporter.sendMail({
            from: config.Email.From,
            to,
            subject,
            text,
            html,
        });
        console.log(`✉️ ${label} sent to ${to}: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
    } catch (error: any) {
        console.error(`❌ Failed to send ${label.toLowerCase()} via SMTP:`, error.message);
        console.warn(`ℹ️ [DEV FALLBACK] ${label} OTP for ${to}: ${otp}`);
        return { success: false, error: error.message };
    }
};

/**
 * Send OTP verification email to user
 */
const sendOtpEmail = async (toEmail: string, otp: number, username: string = "User"): Promise<EmailResult> => {
    return deliverEmail({
        to: toEmail,
        subject: "AspireAI - Verify Your Account",
        text: `Hello ${username},\n\nYour AspireAI OTP verification code is: ${otp}\nThis code will expire in 5 minutes.\n\nDo not share this code with anyone.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px; background-color: #ffffff;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h1 style="color: #4F46E5; margin-bottom: 5px;">AspireAI</h1>
                    <p style="color: #6B7280; font-size: 14px;">Next-Gen AI Resume & Interview Preparation</p>
                </div>
                <div style="padding: 20px; background-color: #F9FAFB; border-radius: 8px;">
                    <h2 style="color: #111827; margin-top: 0;">Email Verification</h2>
                    <p style="color: #4B5563; font-size: 15px; line-height: 1.5;">Hello <strong>${username}</strong>,</p>
                    <p style="color: #4B5563; font-size: 15px; line-height: 1.5;">Thank you for registering on AspireAI. Please use the verification code below to verify your email address and activate your account:</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #4F46E5; background-color: #EEF2FF; padding: 12px 24px; border-radius: 8px; border: 1px dashed #6366F1; display: inline-block;">
                            ${otp}
                        </span>
                    </div>
                    <p style="color: #EF4444; font-size: 13px; margin-bottom: 0;">⏰ This code is valid for <strong>5 minutes</strong>. Do not share this code with anyone.</p>
                </div>
                <div style="text-align: center; margin-top: 25px; color: #9CA3AF; font-size: 12px;">
                    <p>© ${new Date().getFullYear()} AspireAI. All rights reserved.</p>
                </div>
            </div>
            `,
        otp,
        label: "Verification email",
    });
};

/**
 * Send Password Reset OTP email to user
 */
export const sendPasswordResetEmail = async (
    toEmail: string,
    otp: number,
    username: string = "User"
): Promise<EmailResult> => {
    return deliverEmail({
        to: toEmail,
        subject: "AspireAI - Reset Your Password",
        text: `Hello ${username},\n\nYour AspireAI password reset OTP code is: ${otp}\nThis code will expire in 5 minutes.\n\nIf you did not request this, please ignore this email.`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px; background-color: #ffffff;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h1 style="color: #4F46E5; margin-bottom: 5px;">AspireAI</h1>
                    <p style="color: #6B7280; font-size: 14px;">Next-Gen AI Resume & Interview Preparation</p>
                </div>
                <div style="padding: 20px; background-color: #F9FAFB; border-radius: 8px;">
                    <h2 style="color: #111827; margin-top: 0;">Password Reset Request</h2>
                    <p style="color: #4B5563; font-size: 15px; line-height: 1.5;">Hello <strong>${username}</strong>,</p>
                    <p style="color: #4B5563; font-size: 15px; line-height: 1.5;">We received a request to reset your password for your AspireAI account. Use the OTP code below to proceed with setting a new password:</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #4F46E5; background-color: #EEF2FF; padding: 12px 24px; border-radius: 8px; border: 1px dashed #6366F1; display: inline-block;">
                            ${otp}
                        </span>
                    </div>
                    <p style="color: #EF4444; font-size: 13px; margin-bottom: 0;">⏰ This code is valid for <strong>5 minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>
                </div>
                <div style="text-align: center; margin-top: 25px; color: #9CA3AF; font-size: 12px;">
                    <p>© ${new Date().getFullYear()} AspireAI. All rights reserved.</p>
                </div>
            </div>
            `,
        otp,
        label: "Password reset email",
    });
};

export { sendOtpEmail };
export default sendOtpEmail;

