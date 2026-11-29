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
import {
  CreateCoachLayoutDto,
  UpdateCoachLayoutDto,
} from "../dtos/coach-layout.dto";
import { Authenticated } from "../../../common/decorators/authenticated.decorator";
import { withCorrelationMetadata } from "../../../common/observability/correlation-metadata";
import { CatalogServiceClient } from "@app/contracts/generated/catalog/methods.grpc.interfaces";

@Controller("coach-layouts")
@Authenticated()
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class CoachLayoutsController implements OnModuleInit {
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

  @Post() create(@Body() dto: CreateCoachLayoutDto) {
    return this.catalogService.createCoachLayout(this.toGrpcRequest(dto));
  }
  @Get() findAll() {
    return this.catalogService.getCoachLayouts({});
  }
  @Get(":id") findOne(@Param("id") id: string) {
    return this.catalogService.getCoachLayout({ id });
  }
  @Patch(":id") update(
    @Param("id") id: string,
    @Body() dto: UpdateCoachLayoutDto,
  ) {
    return this.catalogService.updateCoachLayout(
      this.toGrpcRequest({ id, ...dto }),
    );
  }
  @Delete(":id") remove(@Param("id") id: string) {
    return this.catalogService.deleteCoachLayout({ id });
  }
}
