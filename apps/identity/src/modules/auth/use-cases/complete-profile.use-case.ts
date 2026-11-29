import { status } from "@grpc/grpc-js";
import { Injectable } from "@nestjs/common";
import { RpcException } from "@nestjs/microservices";
import { validateSync } from "class-validator";
import { I18nService } from "nestjs-i18n";
import { CompleteProfileDto } from "../../users/applicatoin/dtos/complete-profile.dto";
import { UsersService } from "../../users/users.service";
import { AuthLanguage } from "../../../i18n/grpc-language";

@Injectable()
export class CompleteProfileUseCase {
  constructor(
    private readonly usersService: UsersService,
    private readonly i18n: I18nService,
  ) {}

  async execute(dto: CompleteProfileDto, language: AuthLanguage = "ar") {
    const validationErrors = validateSync(
      Object.assign(new CompleteProfileDto(), dto),
      { whitelist: true, forbidNonWhitelisted: true },
    );
    if (validationErrors.length > 0) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: this.i18n.translate("auth.invalidProfileData", {
          lang: language,
        }),
      });
    }

    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: this.i18n.translate("auth.userNotFound", {
          lang: language,
        }),
      });
    }

    if (!user.isVerified) {
      throw new RpcException({
        code: status.PERMISSION_DENIED,
        message: this.i18n.translate("auth.userMustBeVerifiedToCompleteProfile", {
          lang: language,
        }),
      });
    }
    if (user.isProfileCompleted) {
      throw new RpcException({
        code: status.FAILED_PRECONDITION,
        message: this.i18n.translate("auth.profileAlreadyComplete", {
          lang: language,
        }),
      });
    }

    const fullName = dto.fullName.trim();
    const nationalId = dto.nationalId.trim();
    const profileType = dto.profileType.trim();
    const nationality = dto.nationality.trim();
    const phone = this.normalizeEgyptianPhone(dto.phone.trim());

    if (await this.usersService.isNationalIdUsed(nationalId, user.id)) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: this.i18n.translate("auth.nationalIdAlreadyInUse", {
          lang: language,
        }),
      });
    }
    if (await this.usersService.isPhoneUsed(phone, user.id)) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: this.i18n.translate("auth.phoneAlreadyInUse", {
          lang: language,
        }),
      });
    }

    user.completeProfile({
      fullName,
      nationalId,
      phone,
      profileType,
      nationality,
    });
    await this.usersService.save(user);

    return {
      userId: user.id,
      fullName: user.fullName ?? "",
      egyptianMobileNumber: user.phone ?? "",
      nationalId: user.nationalId ?? "",
      complete: user.isProfileCompleted ?? false,
    };
  }

  private normalizeEgyptianPhone(phone: string): string {
    if (phone.startsWith("+20")) {
      return phone;
    }
    if (phone.startsWith("0020")) {
      return `+${phone.slice(2)}`;
    }
    if (phone.startsWith("0")) {
      return `+20${phone.slice(1)}`;
    }
    return `+20${phone}`;
  }
}
