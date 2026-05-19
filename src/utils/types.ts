export interface ActivityPoint {
  timestamp: Date;
  power?: number;
  heartRate?: number;
  cadence?: number;
  elevation?: number;
  speed?: number; // m/s
  lat?: number;
  lon?: number;
}

export interface ActivityData {
  name: string;
  points: ActivityPoint[];
  startTime: Date;
  endTime: Date;
  totalDistance?: number;
}
