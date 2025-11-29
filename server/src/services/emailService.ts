import nodemailer from "nodemailer";

interface EmailOptions {
    to: string;
    subject: string;
    html: string;
}

const isMockMode = (): boolean => {
    return process.env.EMAIL_MOCK_MODE === "true";
};

const getTransporter = () => {
    if (isMockMode()) {
        return null;
    }

    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

const sendEmail = async (options: EmailOptions): Promise<void> => {
    const { to, subject, html } = options;
    const from = process.env.SMTP_FROM || "Trading Agent <noreply@tradingagent.com>";

    if (isMockMode()) {
        console.log("📧 [Mock Email Service]");
        console.log("---------------------------------------------------");
        console.log(`From: ${from}`);
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log("Body:");
        console.log(html);
        console.log("---------------------------------------------------");
        return;
    }

    const transporter = getTransporter();
    if (!transporter) {
        throw new Error("Email transporter not initialized");
    }

    await transporter.sendMail({
        from,
        to,
        subject,
        html,
    });
};

export const sendVerificationEmail = async (email: string, token: string): Promise<void> => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const verificationUrl = `${frontendUrl}/verify-email/${token}`;

    const html = `
    <h1>歡迎加入 Trading Agent!</h1>
    <p>請點擊下方連結驗證您的 Email:</p>
    <a href="${verificationUrl}">${verificationUrl}</a>
    <p>此連結將在 1 小時後失效。</p>
  `;

    await sendEmail({
        to: email,
        subject: "驗證您的 Email - Trading Agent",
        html,
    });
};

export const sendPasswordResetEmail = async (email: string, token: string): Promise<void> => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetUrl = `${frontendUrl}/reset-password/${token}`;

    const html = `
    <h1>重設密碼請求</h1>
    <p>我們收到了您的密碼重設請求。請點擊下方連結設定新密碼:</p>
    <a href="${resetUrl}">${resetUrl}</a>
    <p>此連結將在 30 分鐘後失效。</p>
    <p>如果您沒有請求重設密碼,請忽略此郵件。</p>
  `;

    await sendEmail({
        to: email,
        subject: "重設密碼 - Trading Agent",
        html,
    });
};

export const sendWelcomeEmail = async (email: string, displayName?: string): Promise<void> => {
    const name = displayName || email;
    const html = `
    <h1>歡迎, ${name}!</h1>
    <p>感謝您註冊 Trading Agent。</p>
    <p>您現在可以開始使用我們的智能交易分析服務了。</p>
  `;

    await sendEmail({
        to: email,
        subject: "歡迎加入 Trading Agent",
        html,
    });
};
