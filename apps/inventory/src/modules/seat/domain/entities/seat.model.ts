export interface SeatModel {
  id: string;
  tripId: string;
  coachId: string;
  seatNumber: string;
  rowNumber: number;
  position: number;
  side: string;
  adjacencyGroup: string;
}

export interface CoachModel {
  id: string;
  tripId: string;
  coachNumber: number;
  position: number;
  coachClassId: string;
  layoutId: string;
}
