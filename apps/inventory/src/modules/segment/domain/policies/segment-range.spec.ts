import {
  resolveSegmentRange,
  segmentRangesOverlap,
  SegmentValidationError,
} from './segment-range';

describe('segment ranges', () => {
  const stops = Array.from({ length: 6 }, (_, index) => ({
    stationId: `station-${index + 1}`,
    position: index + 1,
  }));

  it('uses half-open ranges so touching journeys can share a seat', () => {
    const cairoToTanta = resolveSegmentRange(stops, 'station-1', 'station-3');
    const tantaToAlexandria = resolveSegmentRange(
      stops,
      'station-3',
      'station-6',
    );

    expect(cairoToTanta.postgresRange).toBe('[1,3)');
    expect(tantaToAlexandria.postgresRange).toBe('[3,6)');
    expect(segmentRangesOverlap(cairoToTanta, tantaToAlexandria)).toBe(false);
  });

  it('matches elementary stop stretches for every pair on a six-stop route', () => {
    const ranges = stops.flatMap((origin) =>
      stops
        .filter((destination) => destination.position > origin.position)
        .map((destination) =>
          resolveSegmentRange(stops, origin.stationId, destination.stationId),
        ),
    );

    for (const left of ranges) {
      for (const right of ranges) {
        const sharesAStretch = Array.from(
          {
            length:
              Math.min(left.toPosition, right.toPosition) -
              Math.max(left.fromPosition, right.fromPosition),
          },
          (_, offset) => Math.max(left.fromPosition, right.fromPosition) + offset,
        ).some((position) => position < Math.min(left.toPosition, right.toPosition));

        expect(segmentRangesOverlap(left, right)).toBe(sharesAStretch);
      }
    }
  });

  it.each([
    ['station-0', 'station-2', 'ORIGIN_STATION_NOT_FOUND'],
    ['station-1', 'station-7', 'DESTINATION_STATION_NOT_FOUND'],
    ['station-1', 'station-1', 'SAME_STATION'],
    ['station-5', 'station-2', 'DESTINATION_BEFORE_ORIGIN'],
  ] as const)(
    'rejects invalid endpoints with the %s code',
    (origin, destination, code) => {
      expect(() => resolveSegmentRange(stops, origin, destination)).toThrow(
        new SegmentValidationError(code),
      );
    },
  );

  it('rejects a repeated station as an ambiguous endpoint', () => {
    expect(() =>
      resolveSegmentRange(
        [...stops, { stationId: 'station-1', position: 7 }],
        'station-1',
        'station-6',
      ),
    ).toThrow(new SegmentValidationError('ORIGIN_STATION_REPEATED'));
  });
});
