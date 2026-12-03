import {
  Body,
  Controller,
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
  CreateGovernorateDto,
  UpdateGovernorateDto,
} from "../dtos/governorate.dto";
import { Authenticated } from "../../../common/decorators/authenticated.decorator";
import { Roles } from "../../../common/decorators/roles.decorator";
import { withCorrelationMetadata } from "../../../common/observability/correlation-metadata";
import { CatalogServiceClient } from "@app/contracts/generated/catalog/methods.grpc.interfaces";

@Controller("governorates")
@Authenticated()
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class GovernoratesController implements OnModuleInit {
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
  create(@Body() dto: CreateGovernorateDto) {
    return this.catalogService.createGovernorate(this.toGrpcRequest(dto));
  }

  @Get()
  findAll() {
    return this.catalogService.getGovernorates({});
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.catalogService.getGovernorateById({ id });
  }

  @Patch(":id")
  @Roles("operator")
  update(@Param("id") id: string, @Body() dto: UpdateGovernorateDto) {
    return this.catalogService.updateGovernorate(
      this.toGrpcRequest({ id, ...dto }),
    );
  }
}
