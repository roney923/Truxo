/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Admin' | 'Truck Owner' | 'Customer' | 'Investor';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  company?: string;
  rating?: number;
  avatar?: string;
  isVerified?: boolean;
}

export type VehicleType =
  | 'Mini Truck'
  | 'Pickup Truck'
  | 'Tata Ace'
  | 'LCV'
  | 'Container'
  | 'Open Body'
  | 'Closed Body'
  | 'Refrigerated Truck'
  | 'Trailer'
  | 'Hydraulic Trailer'
  | 'Tanker'
  | '14 Wheeler'
  | '18 Wheeler'
  | '22 Wheeler';

export type GoodsType =
  | 'Steel'
  | 'Cement'
  | 'Coal'
  | 'Machinery'
  | 'Agricultural Products'
  | 'Textiles'
  | 'Electronics'
  | 'Furniture'
  | 'Food Products'
  | 'Pharmaceuticals'
  | 'Industrial Equipment'
  | 'Chemicals';

export type ShipmentStatus =
  | 'Available'
  | 'Booked'
  | 'Loading'
  | 'In Transit'
  | 'Arrived'
  | 'Delivered';

export interface Vehicle {
  id: string;
  ownerId: string;
  vehicleNumber: string;
  vehicleType: VehicleType;
  capacity: number; // in Tons
  rcUrl?: string;
  insuranceUrl?: string;
  permitUrl?: string;
  fitnessUrl?: string;
  pollutionUrl?: string;
  isApproved: boolean;
  status: 'Available' | 'On Trip' | 'Maintenance';
}

export interface Driver {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  licenseNumber: string;
  rating: number;
  status: 'Idle' | 'Active' | 'Off-Duty';
  avatar?: string;
}

export interface ReturnTrip {
  id: string;
  truckId: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  vehicleNumber: string;
  vehicleType: VehicleType;
  capacityAvailable: number; // in Tons
  currentLocation: string;
  loadingPoint: string;
  destination: string;
  availableDate: string;
  expectedArrival: string;
  pricePerTon: number; // in INR
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  rating: number;
}

export interface Shipment {
  id: string;
  tripId: string;
  customerId: string;
  customerName: string;
  ownerId: string;
  ownerName: string;
  driverName: string;
  driverPhone: string;
  vehicleNumber: string;
  pickupLocation: string;
  deliveryLocation: string;
  goodsType: GoodsType;
  weight: number; // in Tons
  quantity?: number;
  dimensions?: string;
  value: number; // in INR
  pricePaid: number; // in INR
  paymentStatus: 'Pending' | 'Advance Paid' | 'Escrow' | 'Fully Paid' | 'Refunded';
  status: ShipmentStatus;
  currentLat: number;
  currentLng: number;
  routeCoordinates: [number, number][]; // Progress track points
  eta: string;
  speed: number; // km/h
  isDeviated: boolean;
  timeline: {
    booked?: string;
    loaded?: string;
    inTransit?: string;
    arrived?: string;
    delivered?: string;
  };
  insurance?: {
    provider: string;
    policyNumber: string;
    premium: number;
    coverage: string[];
    isClaimed: boolean;
  };
  pod?: {
    photoUrl?: string;
    docUrl?: string;
    signatureUrl?: string;
    signedBy?: string;
    timestamp?: string;
  };
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole | 'Driver';
  senderName: string;
  text: string;
  timestamp: string;
  fileUrl?: string;
  location?: { lat: number; lng: number; name: string };
}

export interface InsuranceClaim {
  id: string;
  shipmentId: string;
  customerName: string;
  provider: string;
  policyNumber: string;
  reason: 'Damage' | 'Theft' | 'Fire' | 'Accidents' | 'Natural Disasters';
  details: string;
  lossValue: number;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  reportedAt: string;
}

export interface Dispute {
  id: string;
  shipmentId: string;
  parties: string[];
  reason: string;
  details: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}
