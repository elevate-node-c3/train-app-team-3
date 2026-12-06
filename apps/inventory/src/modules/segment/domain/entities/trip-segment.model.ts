export interface TripSegmentModel {
  tripId: string;
  fromStopPosition: number;
  toStopPosition: number;
  originStationId: string;
  destinationStationId: string;
}
