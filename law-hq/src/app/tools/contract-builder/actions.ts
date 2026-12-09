'use server';

import { mailer } from "@/lib/mailer";
import { userForToken } from "@/lib/supabase";

/**
 * Sends the contract email through Gmail SMTP.
 * Replaces the old public Firebase Cloud Function: only the signed-in owner can send.
 * Needs SMTP_USER and SMTP_PASS (a Gmail App Password) in the environment.
 */
export async function sendContractEmail(
    input: { to: string; subject: string; htmlBody: string; fromName: string },
    accessToken: string,
): Promise<{ success: boolean; message: string }> {
    if (!(await userForToken(accessToken))) {
        return { success: false, message: "لازم تكون مسجّل دخول." };
    }

    const { to, subject, htmlBody, fromName } = input;
    if (!to || !subject || !htmlBody || !fromName) {
        return { success: false, message: "البيانات المطلوبة غير كاملة." };
    }

    const mail = mailer();
    if (!mail) {
        return { success: false, message: "بيانات SMTP غير مهيأة على الخادم (SMTP_USER و SMTP_PASS)." };
    }

    try {
        await mail.transporter.sendMail({
            from: { name: fromName.replace(/["<>\r\n]/g, ""), address: mail.from },
            to,
            subject,
            html: htmlBody,
        });
        return { success: true, message: "تم إرسال البريد بنجاح!" };
    } catch (err: any) {
        console.error("Email sending error:", err);
        return { success: false, message: "فشل إرسال البريد: " + (err?.message || "خطأ غير معروف") };
    }
}
