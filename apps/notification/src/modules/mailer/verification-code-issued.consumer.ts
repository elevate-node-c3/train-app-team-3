import { Controller, Logger } from "@nestjs/common";
import {
  Ctx,
  EventPattern,
  Payload,
  RmqContext,
  Transport,
} from "@nestjs/microservices";
import {
  VERIFICATION_CODE_ISSUED_EVENT_KEY,
  type VerificationCodeIssuedEvent,
} from "../../../../../libs/contracts/src/events.interfaces/verification-code-issued.event";
import { MailerService } from "./mailer.service";

@Controller()
export class VerificationCodeIssuedConsumer {
  private readonly logger = new Logger(VerificationCodeIssuedConsumer.name);

  constructor(private readonly mailer: MailerService) {}

  @EventPattern(VERIFICATION_CODE_ISSUED_EVENT_KEY, Transport.RMQ)
  async handle(
    @Payload() event: VerificationCodeIssuedEvent,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    this.logger.log(
      JSON.stringify({
        event: "notification.event.received",
        eventId: event.eventId,
        correlationId: event.correlationId,
      }),
    );
    const { email, code, purpose, expiresAt } = event.payload;
    const language = event.payload.language ?? "ar";
    const description =
      language === "ar"
        ? purpose === "password-reset"
          ? "إعادة تعيين كلمة المرور"
          : "التحقق من البريد الإلكتروني"
        : purpose === "password-reset"
          ? "password reset"
          : "email verification";
    const subject =
      language === "ar"
        ? `رمز ${description} الخاص بك`
        : `Your ${description} code`;
    const text =
      language === "ar"
        ? `رمز ${description} هو ${code}. تنتهي صلاحيته في ${expiresAt}.`
        : `Your ${description} code is ${code}. It expires at ${expiresAt}.`;
    const html =
      language === "ar"
        ? `<p>رمز ${description} هو <strong>${code}</strong>.</p><p>تنتهي صلاحيته في ${expiresAt}.</p>`
        : `<p>Your ${description} code is <strong>${code}</strong>.</p><p>It expires at ${expiresAt}.</p>`;

    await this.mailer.send({
      to: email,
      subject,
      text,
      html,
    });

    const channel = context.getChannelRef();
    channel.ack(context.getMessage());
  }
}
