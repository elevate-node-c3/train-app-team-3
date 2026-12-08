export type AllocationLevel = 'SIDE_BY_SIDE' | 'SAME_COACH' | 'SPLIT';

export interface AllocationSeat {
  seatId: string;
  coachId: string;
  coachNumber: number;
  coachPosition: number;
  seatNumber: string;
  rowNumber: number;
  position: number;
  adjacencyGroup: string;
}

export interface SeatAllocation {
  level: AllocationLevel;
  seats: AllocationSeat[];
}

interface SeatSet {
  seats: AllocationSeat[];
  adjacentPairs: number;
}

interface SplitSet extends SeatSet {
  coaches: number;
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareSeat(left: AllocationSeat, right: AllocationSeat): number {
  return (
    left.coachPosition - right.coachPosition ||
    left.rowNumber - right.rowNumber ||
    compareText(left.adjacencyGroup, right.adjacencyGroup) ||
    left.position - right.position ||
    compareText(left.seatNumber, right.seatNumber)
  );
}

function isAdjacent(left: AllocationSeat, right: AllocationSeat): boolean {
  return (
    left.coachId === right.coachId &&
    left.rowNumber === right.rowNumber &&
    left.adjacencyGroup === right.adjacencyGroup &&
    Math.abs(left.position - right.position) === 1
  );
}

function adjacentPairCount(seats: AllocationSeat[]): number {
  let pairs = 0;
  for (let left = 0; left < seats.length; left++) {
    for (let right = left + 1; right < seats.length; right++) {
      if (isAdjacent(seats[left], seats[right])) pairs++;
    }
  }
  return pairs;
}

function compareSeatSets(left: SeatSet, right: SeatSet): number {
  if (left.adjacentPairs !== right.adjacentPairs) {
    return right.adjacentPairs - left.adjacentPairs;
  }
  const leftSeats = [...left.seats].sort(compareSeat);
  const rightSeats = [...right.seats].sort(compareSeat);
  for (let index = 0; index < leftSeats.length; index++) {
    const compared = compareSeat(leftSeats[index], rightSeats[index]);
    if (compared !== 0) return compared;
  }
  return 0;
}

function combinations<T>(
  values: T[],
  size: number,
  visit: (combination: T[]) => void,
): void {
  const selected: T[] = [];
  function collect(start: number): void {
    if (selected.length === size) {
      visit([...selected]);
      return;
    }
    for (let index = start; index <= values.length - (size - selected.length); index++) {
      selected.push(values[index]);
      collect(index + 1);
      selected.pop();
    }
  }
  collect(0);
}

function bestSet(seats: AllocationSeat[], size: number): SeatSet | undefined {
  if (seats.length < size) return undefined;
  let best: SeatSet | undefined;
  combinations(seats, size, (selection) => {
    const candidate = {
      seats: selection,
      adjacentPairs: adjacentPairCount(selection),
    };
    if (!best || compareSeatSets(candidate, best) < 0) best = candidate;
  });
  return best;
}

function findSideBySide(
  seats: AllocationSeat[],
  size: number,
): AllocationSeat[] | undefined {
  if (size === 1) return undefined;
  const groups = new Map<string, AllocationSeat[]>();
  for (const seat of seats) {
    const key = `${seat.coachId}:${seat.rowNumber}:${seat.adjacencyGroup}`;
    groups.set(key, [...(groups.get(key) ?? []), seat]);
  }

  const runs: AllocationSeat[][] = [];
  for (const group of groups.values()) {
    const ordered = [...group].sort((left, right) => left.position - right.position);
    for (let start = 0; start <= ordered.length - size; start++) {
      const run = ordered.slice(start, start + size);
      if (run.every((seat, index) => seat.position === run[0].position + index)) {
        runs.push(run);
      }
    }
  }
  runs.sort((left, right) => {
    for (let index = 0; index < left.length; index++) {
      const compared = compareSeat(left[index], right[index]);
      if (compared !== 0) return compared;
    }
    return 0;
  });
  return runs[0];
}

function bestSingleton(seats: AllocationSeat[]): AllocationSeat {
  const ordered = [...seats].sort(compareSeat);
  const unpaired = ordered.filter(
    (seat) => !ordered.some((other) => other.seatId !== seat.seatId && isAdjacent(seat, other)),
  );
  return (unpaired.length ? unpaired : ordered)[0];
}

export function allocateSeats(
  availableSeats: AllocationSeat[],
  groupSize: number,
): SeatAllocation | undefined {
  if (!Number.isInteger(groupSize) || groupSize < 1 || groupSize > 4) {
    throw new RangeError('Group size must be an integer from 1 to 4');
  }
  if (availableSeats.length < groupSize) return undefined;

  const orderedSeats = [...availableSeats].sort(compareSeat);
  if (groupSize === 1) {
    return { level: 'SAME_COACH', seats: [bestSingleton(orderedSeats)] };
  }

  const adjacent = findSideBySide(orderedSeats, groupSize);
  if (adjacent) return { level: 'SIDE_BY_SIDE', seats: adjacent };

  const coachSeats = new Map<string, AllocationSeat[]>();
  for (const seat of orderedSeats) {
    coachSeats.set(seat.coachId, [...(coachSeats.get(seat.coachId) ?? []), seat]);
  }
  const orderedCoaches = [...coachSeats.values()].sort(
    (left, right) => left[0].coachPosition - right[0].coachPosition,
  );

  let sameCoach: SeatSet | undefined;
  for (const seats of orderedCoaches) {
    const candidate = bestSet(seats, groupSize);
    if (candidate && (!sameCoach || compareSeatSets(candidate, sameCoach) < 0)) {
      sameCoach = candidate;
    }
  }
  if (sameCoach) return { level: 'SAME_COACH', seats: sameCoach.seats };

  let allocations = new Map<number, SplitSet>([
    [0, { seats: [], adjacentPairs: 0, coaches: 0 }],
  ]);
  for (const seats of orderedCoaches) {
    const options: SeatSet[] = [{ seats: [], adjacentPairs: 0 }];
    for (let size = 1; size <= Math.min(groupSize, seats.length); size++) {
      const option = bestSet(seats, size);
      if (option) options.push(option);
    }
    const next = new Map(allocations);
    for (const [allocated, previous] of allocations) {
      for (const option of options.slice(1)) {
        const total = allocated + option.seats.length;
        if (total > groupSize) continue;
        const candidate: SplitSet = {
          seats: [...previous.seats, ...option.seats].sort(compareSeat),
          adjacentPairs: previous.adjacentPairs + option.adjacentPairs,
          coaches: previous.coaches + 1,
        };
        const current = next.get(total);
        if (
          !current ||
          candidate.coaches < current.coaches ||
          (candidate.coaches === current.coaches &&
            compareSeatSets(candidate, current) < 0)
        ) {
          next.set(total, candidate);
        }
      }
    }
    allocations = next;
  }

  const split = allocations.get(groupSize);
  return split ? { level: 'SPLIT', seats: split.seats } : undefined;
}
