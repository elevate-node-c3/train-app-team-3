export interface OrderedStop {
  stationId: string;
  position: number;
}

export type SegmentProblemCode =
  | 'ORIGIN_STATION_NOT_FOUND'
  | 'DESTINATION_STATION_NOT_FOUND'
  | 'ORIGIN_STATION_REPEATED'
  | 'DESTINATION_STATION_REPEATED'
  | 'SAME_STATION'
  | 'DESTINATION_BEFORE_ORIGIN';

export class SegmentValidationError extends Error {
  constructor(readonly code: SegmentProblemCode) {
    super(code);
    this.name = 'SegmentValidationError';
  }
}

export interface StopRange {
  fromPosition: number;
  toPosition: number;
  postgresRange: string;
}

export function resolveSegmentRange(
  stops: OrderedStop[],
  originStationId: string,
  destinationStationId: string,
): StopRange {
  if (originStationId === destinationStationId) {
    throw new SegmentValidationError('SAME_STATION');
  }

  const origins = stops.filter((stop) => stop.stationId === originStationId);
  if (origins.length === 0) {
    throw new SegmentValidationError('ORIGIN_STATION_NOT_FOUND');
  }
  if (origins.length > 1) {
    throw new SegmentValidationError('ORIGIN_STATION_REPEATED');
  }

  const destinations = stops.filter(
    (stop) => stop.stationId === destinationStationId,
  );
  if (destinations.length === 0) {
    throw new SegmentValidationError('DESTINATION_STATION_NOT_FOUND');
  }
  if (destinations.length > 1) {
    throw new SegmentValidationError('DESTINATION_STATION_REPEATED');
  }

  const fromPosition = origins[0].position;
  const toPosition = destinations[0].position;
  if (toPosition < fromPosition) {
    throw new SegmentValidationError('DESTINATION_BEFORE_ORIGIN');
  }

  return {
    fromPosition,
    toPosition,
    postgresRange: `[${fromPosition},${toPosition})`,
  };
}

export function segmentRangesOverlap(
  left: Pick<StopRange, 'fromPosition' | 'toPosition'>,
  right: Pick<StopRange, 'fromPosition' | 'toPosition'>,
): boolean {
  return (
    left.fromPosition < right.toPosition &&
    right.fromPosition < left.toPosition
  );
}
