export interface LocationMapProps {
  userLat: number;
  userLng: number;
  officeLat?: number;
  officeLng?: number;
  radius?: number; // meters
  className?: string;
}
