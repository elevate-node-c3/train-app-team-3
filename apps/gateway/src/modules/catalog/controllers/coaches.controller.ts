import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Patch,
  Post,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { ClientGrpc } from "@nestjs/microservices";
import { toCatalogGrpcMessage } from "libs/contracts/src/catalog-message.mapper";
import { CreateCoachDto, UpdateCoachDto } from "../dtos/coach.dto";
import { Authenticated } from "../../../common/decorators/authenticated.decorator";
import { Roles } from "../../../common/decorators/roles.decorator";
import { withCorrelationMetadata } from "../../../common/observability/correlation-metadata";
import { CatalogServiceClient } from "@app/contracts/generated/catalog/methods.grpc.interfaces";

@Controller("coaches")
@Authenticated()
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class CoachesController implements OnModuleInit {
  private catalogService!: CatalogServiceClient;
  constructor(@Inject("CATALOG_PACKAGE") private readonly client: ClientGrpc) {}
  onModuleInit() {
    this.catalogService = withCorrelationMetadata(
      this.client.getService<CatalogServiceClient>("CatalogService"),
    );
  }
  private toGrpcRequest<Payload>(payload: Payload) {
    return toCatalogGrpcMessage(payload);
  }

  @Post()
  @Roles("operator")
  create(@Body() dto: CreateCoachDto) {
    return this.catalogService.createCoach(this.toGrpcRequest(dto));
  }
  @Get() findAll() {
    return this.catalogService.getCoaches({});
  }
  @Get(":id") findOne(@Param("id") id: string) {
    return this.catalogService.getCoach({ id });
  }
  @Patch(":id")
  @Roles("operator")
  update(@Param("id") id: string, @Body() dto: UpdateCoachDto) {
    return this.catalogService.updateCoach(this.toGrpcRequest({ id, ...dto }));
  }
  @Delete(":id")
  @Roles("operator")
  remove(@Param("id") id: string) {
    return this.catalogService.deleteCoach({ id });
  }
}
