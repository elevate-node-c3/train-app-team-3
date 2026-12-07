import { AllocationSeat, allocateSeats } from './seat-allocation';

function layoutSeats(
  coachId: string,
  coachNumber: number,
  coachPosition: number,
  rows: number,
  left: number,
  right: number,
): AllocationSeat[] {
  const seats: AllocationSeat[] = [];
  let seatNumber = 1;
  for (let rowNumber = 1; rowNumber <= rows; rowNumber++) {
    for (let position = 1; position <= left; position++) {
      seats.push({
        seatId: `${coachId}-${seatNumber}`,
        coachId,
        coachNumber,
        coachPosition,
        seatNumber: String(seatNumber++),
        rowNumber,
        position,
        adjacencyGroup: `R${rowNumber}-LEFT`,
      });
    }
    for (let position = 1; position <= right; position++) {
      seats.push({
        seatId: `${coachId}-${seatNumber}`,
        coachId,
        coachNumber,
        coachPosition,
        seatNumber: String(seatNumber++),
        rowNumber,
        position,
        adjacencyGroup: `R${rowNumber}-RIGHT`,
      });
    }
  }
  return seats;
}

describe('allocateSeats', () => {
  it.each([
    { layout: '2+1', left: 2, right: 1, levels: ['SAME_COACH', 'SIDE_BY_SIDE', 'SAME_COACH', 'SAME_COACH'] },
    { layout: '2+2', left: 2, right: 2, levels: ['SAME_COACH', 'SIDE_BY_SIDE', 'SAME_COACH', 'SAME_COACH'] },
    { layout: '3+2', left: 3, right: 2, levels: ['SAME_COACH', 'SIDE_BY_SIDE', 'SIDE_BY_SIDE', 'SAME_COACH'] },
  ])('allocates groups of 1–4 in a $layout layout', ({ left, right, levels }) => {
    const seats = layoutSeats('coach', 5, 1, 2, left, right);
    for (let groupSize = 1; groupSize <= 4; groupSize++) {
      expect(allocateSeats(seats, groupSize)?.level).toBe(levels[groupSize - 1]);
    }
  });

  it('does not treat consecutive seat numbers across the aisle as adjacent', () => {
    const acrossAisle = layoutSeats('coach', 5, 1, 1, 2, 2).filter(
      (seat) => seat.seatNumber === '2' || seat.seatNumber === '3',
    );

    expect(allocateSeats(acrossAisle, 2)?.level).toBe('SAME_COACH');
  });

  it('prefers four scattered seats in one coach over two adjacent pairs elsewhere', () => {
    const seats = [
      ...layoutSeats('first', 3, 1, 2, 2, 2).filter((seat) => seat.seatNumber !== '1' && seat.seatNumber !== '4'),
      ...layoutSeats('second', 5, 2, 1, 2, 0).slice(0, 2),
      ...layoutSeats('third', 6, 3, 1, 2, 0).slice(0, 2),
    ];

    const allocation = allocateSeats(seats, 4);

    expect(allocation?.level).toBe('SAME_COACH');
    expect(allocation?.seats.every((seat) => seat.coachId === 'first')).toBe(true);
  });

  it('uses the fewest coaches and preserves the maximum number of adjacent pairs when split', () => {
    const first = layoutSeats('first', 5, 1, 1, 2, 0);
    const second = layoutSeats('second', 6, 2, 1, 2, 0);

    const allocation = allocateSeats([...first, ...second], 4);

    expect(allocation?.level).toBe('SPLIT');
    expect(new Set(allocation?.seats.map((seat) => seat.coachId)).size).toBe(2);
    expect(allocation?.seats.map((seat) => seat.coachId)).toEqual([
      'first',
      'first',
      'second',
      'second',
    ]);
  });

  it('does not offer a group of four as three adjacent seats plus an unrelated seat', () => {
    const first = layoutSeats('first', 5, 1, 1, 3, 0);
    const second = layoutSeats('second', 6, 2, 1, 1, 0);

    const allocation = allocateSeats([...first, ...second], 4);

    expect(allocation?.level).toBe('SPLIT');
    expect(allocation?.seats).toHaveLength(4);
    expect(allocation?.seats.filter((seat) => seat.coachId === 'first')).toHaveLength(3);
  });

  it.each([
    { groupSize: 2, firstCount: 1, secondCount: 1 },
    { groupSize: 3, firstCount: 2, secondCount: 1 },
    { groupSize: 4, firstCount: 2, secondCount: 2 },
  ])('splits a group of $groupSize across the fewest coaches', ({
    groupSize,
    firstCount,
    secondCount,
  }) => {
    const first = layoutSeats('first', 5, 1, 1, 2, 0).slice(0, firstCount);
    const second = layoutSeats('second', 6, 2, 1, 2, 0).slice(0, secondCount);

    const allocation = allocateSeats([...first, ...second], groupSize);

    expect(allocation?.level).toBe('SPLIT');
    expect(new Set(allocation?.seats.map((seat) => seat.coachId)).size).toBe(2);
  });

  it('steers a single traveller to a seat that does not break up a free adjacent pair', () => {
    const seats = layoutSeats('coach', 5, 1, 2, 2, 0).filter(
      (seat) => seat.seatNumber !== '4',
    );

    const allocation = allocateSeats(seats, 1);

    expect(allocation?.seats[0].seatNumber).toBe('3');
  });

  it('returns no allocation when fewer seats are available than the group size', () => {
    expect(allocateSeats(layoutSeats('coach', 5, 1, 1, 2, 0), 3)).toBeUndefined();
  });
});
