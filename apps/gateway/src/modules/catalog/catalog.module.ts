import { Module } from "@nestjs/common";
import { CatalogClientModule } from "../../clients/catalog/catalog-client.module";
import { AuthModule } from "../auth/auth.module";
import { StationsController } from "./controllers/stations.controller";
import { GovernoratesController } from "./controllers/governorates.controller";
import { CitiesController } from "./controllers/cities.controller";
import { TrainTypesController } from "./controllers/train-types.controller";
import { CoachClassesController } from "./controllers/coach-classes.controller";
import { TrainsController } from "./controllers/trains.controller";
import { CoachLayoutsController } from "./controllers/coach-layouts.controller";
import { CoachesController } from "./controllers/coaches.controller";
import { TimetablesController } from "./controllers/timetables.controller";
import { TimetableStopsController } from "./controllers/timetable-stops.controller";
import { TripSearchController } from "./controllers/trip-search.controller";

@Module({
  imports: [CatalogClientModule, AuthModule],
  controllers: [
    StationsController,
    GovernoratesController,
    CitiesController,
    TrainTypesController,
    CoachClassesController,
    TrainsController,
    CoachLayoutsController,
    CoachesController,
    TimetablesController,
    TimetableStopsController,
    TripSearchController,
  ],
})
export class CatalogModule {}
