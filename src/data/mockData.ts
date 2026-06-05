/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReturnTrip, Vehicle, Driver, Shipment, Dispute, InsuranceClaim } from '../types';

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'v-101',
    ownerId: 'owner-1',
    vehicleNumber: 'MH-12-QW-8845',
    vehicleType: 'Trailer',
    capacity: 25,
    isApproved: true,
    status: 'Available',
    rcUrl: 'DOC-rc-8845.pdf',
    insuranceUrl: 'DOC-ins-8845.pdf',
    permitUrl: 'DOC-per-8845.pdf',
  },
  {
    id: 'v-102',
    ownerId: 'owner-1',
    vehicleNumber: 'OR-14-AK-5502',
    vehicleType: 'Open Body',
    capacity: 15,
    isApproved: true,
    status: 'On Trip',
    rcUrl: 'DOC-rc-5502.pdf',
    insuranceUrl: 'DOC-ins-5502.pdf',
    permitUrl: 'DOC-per-5502.pdf',
  },
  {
    id: 'v-103',
    ownerId: 'owner-1',
    vehicleNumber: 'WB-02-Y-1290',
    vehicleType: 'Container',
    capacity: 12,
    isApproved: true,
    status: 'Available',
    rcUrl: 'DOC-rc-1290.pdf',
    insuranceUrl: 'DOC-ins-1290.pdf',
  },
  {
    id: 'v-104',
    ownerId: 'owner-2',
    vehicleNumber: 'KA-03-MM-7114',
    vehicleType: 'Closed Body',
    capacity: 8,
    isApproved: false, // Pending verification
    status: 'Available',
    rcUrl: 'DOC-rc-7114.pdf',
  }
];

export const INITIAL_DRIVERS: Driver[] = [
  {
    id: 'drv-1',
    ownerId: 'owner-1',
    name: 'Baldev Singh',
    phone: '+91 98765 11223',
    licenseNumber: 'DL-142018002931',
    rating: 4.8,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
  },
  {
    id: 'drv-2',
    ownerId: 'owner-1',
    name: 'Ramesh Kumar',
    phone: '+91 91234 56789',
    licenseNumber: 'HR-262015093821',
    rating: 4.6,
    status: 'Idle',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
  },
  {
    id: 'drv-3',
    ownerId: 'owner-2',
    name: 'Suresh Patil',
    phone: '+91 93456 78901',
    licenseNumber: 'MH-122019001834',
    rating: 4.9,
    status: 'Idle',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
  }
];

export const INITIAL_RETURN_TRIPS: ReturnTrip[] = [
  {
    id: 'trip-1',
    truckId: 'v-101',
    ownerId: 'owner-1',
    ownerName: 'Punjab Freight Carriers',
    ownerPhone: '+91 99887 76655',
    vehicleNumber: 'MH-12-QW-8845',
    vehicleType: 'Trailer',
    capacityAvailable: 22,
    currentLocation: 'Kolkata, West Bengal (Unloading)',
    loadingPoint: 'Howrah Goods Yard',
    destination: 'Rourkela, Odisha',
    availableDate: '2026-06-06',
    expectedArrival: '2026-06-07',
    pricePerTon: 1400, // Kolkata to Rourkela Return trip
    driverId: 'drv-1',
    driverName: 'Baldev Singh',
    driverPhone: '+91 98765 11223',
    rating: 4.9,
  },
  {
    id: 'trip-2',
    truckId: 'v-103',
    ownerId: 'owner-1',
    ownerName: 'Punjab Freight Carriers',
    ownerPhone: '+91 99887 76655',
    vehicleNumber: 'WB-02-Y-1290',
    vehicleType: 'Container',
    capacityAvailable: 12,
    currentLocation: 'Chennai, Tamil Nadu',
    loadingPoint: 'Guindy Ind. Estate',
    destination: 'Bangalore, Karnataka',
    availableDate: '2026-06-05',
    expectedArrival: '2026-06-06',
    pricePerTon: 950,
    driverId: 'drv-2',
    driverName: 'Ramesh Kumar',
    driverPhone: '+91 91234 56789',
    rating: 4.7,
  },
  {
    id: 'trip-3',
    truckId: 'v-102',
    ownerId: 'owner-2',
    ownerName: 'Patil Agro Logistics',
    ownerPhone: '+91 98220 12345',
    vehicleNumber: 'MH-14-ED-4100',
    vehicleType: 'Open Body',
    capacityAvailable: 15,
    currentLocation: 'Jaipur, Rajasthan',
    loadingPoint: 'VKI Industrial Area',
    destination: 'Delhi NCR',
    availableDate: '2026-06-07',
    expectedArrival: '2026-06-08',
    pricePerTon: 1100,
    driverId: 'drv-3',
    driverName: 'Suresh Patil',
    driverPhone: '+91 93456 78901',
    rating: 4.8,
  },
  {
    id: 'trip-4',
    truckId: 'v-105',
    ownerId: 'owner-3',
    ownerName: 'Grewal Roadlines',
    ownerPhone: '+91 94140 99999',
    vehicleNumber: 'HR-55-A-9281',
    vehicleType: '18 Wheeler',
    capacityAvailable: 35,
    currentLocation: 'Mumbai JNP Port',
    loadingPoint: 'Panvel Logistic Park',
    destination: 'Ahmedabad, Gujarat',
    availableDate: '2026-06-06',
    expectedArrival: '2026-06-07',
    pricePerTon: 1600,
    driverName: 'Harbhajan Singh',
    driverPhone: '+91 90011 22334',
    rating: 4.9,
  }
];

export const INITIAL_SHIPMENTS: Shipment[] = [
  {
    id: 'sh-501',
    tripId: 'trip-2',
    customerId: 'cust-1',
    customerName: 'Rohit Kumar Sahu',
    ownerId: 'owner-1',
    ownerName: 'Punjab Freight Carriers',
    driverName: 'Ramesh Kumar',
    driverPhone: '+91 91234 56789',
    vehicleNumber: 'WB-02-Y-1290',
    pickupLocation: 'Guindy Ind. Estate, Chennai',
    deliveryLocation: 'Whitefield Logistic Hub, Bangalore',
    goodsType: 'Electronics',
    weight: 8.5,
    quantity: 42,
    dimensions: '12x8x8 ft',
    value: 4500000,
    pricePaid: 8075, // 8.5 tons * 950 INR/ton
    paymentStatus: 'Escrow',
    status: 'In Transit',
    currentLat: 12.9716 + 0.15, // Interpolated location between Chennai and Bangalore
    currentLng: 77.5946 + 1.2,
    routeCoordinates: [
      [13.0827, 80.2707], // Chennai
      [12.9224, 79.1325], // Vellore
      [12.9716, 77.5946]  // Bangalore
    ],
    eta: 'Today, 06:15 PM',
    speed: 52,
    isDeviated: false,
    timeline: {
      booked: '2026-06-05T09:00:00Z',
      loaded: '2026-06-05T11:30:00Z',
      inTransit: '2026-06-05T12:00:00Z'
    },
    insurance: {
      provider: 'HDFC Ergo',
      policyNumber: 'HE-LOG-99281-90',
      premium: 450,
      coverage: ['Damage', 'Theft', 'Accidents'],
      isClaimed: false
    }
  },
  {
    id: 'sh-502',
    tripId: 'trip-1',
    customerId: 'cust-2',
    customerName: 'Tata Steel Corp Logistics',
    ownerId: 'owner-1',
    ownerName: 'Punjab Freight Carriers',
    driverName: 'Baldev Singh',
    driverPhone: '+91 98765 11223',
    vehicleNumber: 'MH-12-QW-8845',
    pickupLocation: 'Howrah Goods Yard, Kolkata',
    deliveryLocation: 'Rourkela Steel Plant Gate 4, Odisha',
    goodsType: 'Industrial Equipment',
    weight: 20,
    quantity: 1,
    dimensions: '30x10x10 ft',
    value: 8500000,
    pricePaid: 28000, // 20 tons * 1400 INR/ton
    paymentStatus: 'Fully Paid',
    status: 'Delivered',
    currentLat: 22.2492,
    currentLng: 84.8828, // Rourkela
    routeCoordinates: [
      [22.5726, 88.3639], // Kolkata
      [22.3460, 87.2300], // Kharagpur
      [22.2492, 84.8828]  // Rourkela
    ],
    eta: 'Delivered',
    speed: 0,
    isDeviated: false,
    timeline: {
      booked: '2026-06-04T08:00:00Z',
      loaded: '2026-06-04T10:00:00Z',
      inTransit: '2026-06-04T11:00:00Z',
      arrived: '2026-06-05T04:30:00Z',
      delivered: '2026-06-05T05:15:00Z'
    },
    pod: {
      photoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=400',
      docUrl: 'POD-502-RECEIPT.pdf',
      signatureUrl: 'https://images.unsplash.com/photo-1599508704512-2f19efd1e35f?w=120',
      signedBy: 'A. K. Banerjee (Store Manager)',
      timestamp: '2026-06-05T10:45:00Z'
    }
  }
];

export const INITIAL_DISPUTES: Dispute[] = [
  {
    id: 'disp-1',
    shipmentId: 'sh-501',
    parties: ['Rohit Kumar Sahu (Customer)', 'Punjab Freight Carriers (Truck Owner)'],
    reason: 'Loading Delays at Hub',
    details: 'Customer reports vehicle arrived 45 minutes late. Truck owner explains road congestion near Port entry point.',
    status: 'Open',
    createdAt: '2026-06-05T12:30:00Z'
  }
];

export const INITIAL_CLAIMS: InsuranceClaim[] = [
  {
    id: 'claim-1',
    shipmentId: 'sh-502',
    customerName: 'Tata Steel Corp Logistics',
    provider: 'HDFC Ergo',
    policyNumber: 'HE-LOG-81239',
    reason: 'Damage',
    details: 'During offloading at Gate 4, rear container hydraulic door suffered minor bend due to warehouse crane misalignment.',
    lossValue: 35000,
    status: 'Submitted',
    reportedAt: '2026-06-05T06:00:00Z'
  }
];

export const INDIA_HUBS = [
  { name: 'Kolkata', lat: 21.3, lng: 73.1, x: 74, y: 55 }, // Normalized screen offsets for clean vector map plotting
  { name: 'Rourkela', lat: 20.2, lng: 70.3, x: 67, y: 64 },
  { name: 'Chennai', lat: 10.1, lng: 69.8, x: 60, y: 88 },
  { name: 'Bangalore', lat: 11.2, lng: 66.8, x: 50, y: 84 },
  { name: 'Mumbai', lat: 16.5, lng: 62.1, x: 30, y: 68 },
  { name: 'Delhi', lat: 26.1, lng: 66.5, x: 45, y: 34 },
  { name: 'Jaipur', lat: 24.5, lng: 64.9, x: 38, y: 39 },
  { name: 'Ahmedabad', lat: 21.0, lng: 61.9, x: 28, y: 53 },
  { name: 'Hyderabad', lat: 15.1, lng: 68.2, x: 55, y: 74 },
  { name: 'Vijayawada', lat: 14.5, lng: 70.4, x: 61, y: 76 }
];
