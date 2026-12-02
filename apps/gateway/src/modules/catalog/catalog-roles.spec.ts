import "reflect-metadata";
import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { I18nService } from "nestjs-i18n";
import { GatewayLogger } from "../../common/observability/gateway-logger.service";
import { REQUIRED_ROLES_KEY, RolesGuard } from "../../common/guards/roles.guard";
import { StationsController } from "./controllers/stations.controller";
import { CitiesController } from "./controllers/cities.controller";
import { GovernoratesController } from "./controllers/governorates.controller";
import { TrainTypesController } from "./controllers/train-types.controller";
import { CoachClassesController } from "./controllers/coach-classes.controller";
import { TrainsController } from "./controllers/trains.controller";
import { CoachesController } from "./controllers/coaches.controller";
import { CoachLayoutsController } from "./controllers/coach-layouts.controller";
import { TimetablesController } from "./controllers/timetables.controller";
import { TimetableStopsController } from "./controllers/timetable-stops.controller";

const writeHandlers = [
  StationsController.prototype.createStation,
  StationsController.prototype.updateStation,
  StationsController.prototype.updateAlternativeNames,
  StationsController.prototype.updateStationStatus,
  CitiesController.prototype.create,
  CitiesController.prototype.update,
  GovernoratesController.prototype.create,
  GovernoratesController.prototype.update,
  TrainTypesController.prototype.create,
  TrainTypesController.prototype.update,
  TrainTypesController.prototype.remove,
  CoachClassesController.prototype.create,
  CoachClassesController.prototype.update,
  CoachClassesController.prototype.remove,
  TrainsController.prototype.create,
  TrainsController.prototype.update,
  TrainsController.prototype.remove,
  CoachesController.prototype.create,
  CoachesController.prototype.update,
  CoachesController.prototype.remove,
  CoachLayoutsController.prototype.create,
  CoachLayoutsController.prototype.update,
  CoachLayoutsController.prototype.remove,
  TimetablesController.prototype.create,
  TimetablesController.prototype.update,
  TimetablesController.prototype.remove,
  TimetableStopsController.prototype.create,
  TimetableStopsController.prototype.update,
  TimetableStopsController.prototype.remove,
];

describe("Catalog write authorization", () => {
  it.each(writeHandlers)("requires the operator role on write handlers", (handler) => {
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, handler)).toEqual([
      "operator",
    ]);
  });

  it("allows operators and rejects travellers", () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(["operator"]),
    } as unknown as Reflector;
    const i18n = {
      translate: jest.fn().mockReturnValue("Not authorized"),
    } as unknown as I18nService;
    const logger = {
      warn: jest.fn(),
    } as unknown as GatewayLogger;
    const guard = new RolesGuard(reflector, i18n, logger);
    const contextFor = (roles: string[]) =>
      ({
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: () => ({
          getRequest: () => ({ user: { roles } }),
        }),
      }) as unknown as ExecutionContext;

    expect(guard.canActivate(contextFor(["operator"]))).toBe(true);
    expect(() => guard.canActivate(contextFor(["traveller"]))).toThrow(
      ForbiddenException,
    );
  });
});
