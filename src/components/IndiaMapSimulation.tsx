/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import * as d3 from 'd3';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { INITIAL_RETURN_TRIPS } from '../data/mockData';
import { Truck, MapPin, Navigation, RefreshCw, AlertCircle } from 'lucide-react';

interface IndiaMapSimulationProps {
  onSelectRoute?: (pickup: string, destination: string) => void;
}

// Map the list of standard hubs to real exact geospatial latitudes and longitudes
const REAL_HUBS = [
  { name: 'Delhi', lat: 28.6139, lng: 77.2090, state: 'Delhi (NCR)', capacity: '94%', activeVehicles: 64 },
  { name: 'Mumbai', lat: 19.0760, lng: 72.8777, state: 'Maharashtra', capacity: '88%', activeVehicles: 82 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, state: 'Karnataka', capacity: '91%', activeVehicles: 58 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu', capacity: '85%', activeVehicles: 49 },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639, state: 'West Bengal', capacity: '86%', activeVehicles: 41 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, state: 'Telangana', capacity: '89%', activeVehicles: 52 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, state: 'Gujarat', capacity: '90%', activeVehicles: 47 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873, state: 'Rajasthan', capacity: '81%', activeVehicles: 33 },
  { name: 'Rourkela', lat: 22.2492, lng: 84.8828, state: 'Odisha', capacity: '78%', activeVehicles: 28 },
  { name: 'Vijayawada', lat: 16.5062, lng: 80.6480, state: 'Andhra Pradesh', capacity: '83%', activeVehicles: 36 }
];

// Major logistics corridors across India for structural background overlays
const REAL_CORRIDORS = [
  {
    name: 'Golden Quadrilateral North-West',
    stops: ['Delhi', 'Jaipur', 'Ahmedabad', 'Mumbai'],
    color: '#FFC107',
    dashArray: '3,3'
  },
  {
    name: 'Golden Quadrilateral South-West',
    stops: ['Mumbai', 'Bengaluru', 'Chennai'],
    color: '#121212',
    dashArray: '4,4'
  },
  {
    name: 'Golden Quadrilateral South-East',
    stops: ['Chennai', 'Vijayawada', 'Rourkela', 'Kolkata'],
    color: '#FFC107',
    dashArray: '3,3'
  },
  {
    name: 'North-South Arterial Highway',
    stops: ['Delhi', 'Jaipur', 'Hyderabad', 'Bengaluru'],
    color: '#121212',
    dashArray: '5,5'
  }
];

const LOCAL_FALLBACK_GEOJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'India Outer Boundary' },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [77.2090, 31.0], [79.5000, 30.5], [81.0000, 28.5], [85.0000, 27.0],
          [88.3639, 24.5], [91.5000, 26.0], [95.5000, 27.5], [94.5000, 25.0],
          [92.5000, 22.5], [89.0000, 22.5], [86.0000, 20.0], [81.5000, 16.5],
          [80.0000, 13.0], [79.5000, 10.5], [77.5000, 8.0], [76.0000, 10.0],
          [74.0000, 15.0], [73.0000, 19.0], [70.0000, 21.0], [68.5000, 23.5],
          [71.0000, 26.0], [74.0000, 30.0], [75.0000, 32.5], [76.0000, 34.5],
          [77.2090, 31.0]
        ]]
      }
    }
  ]
};

// Helper name resolver for backwards compatibility with database context
const getHubByName = (name?: string) => {
  if (!name || typeof name !== 'string') return undefined;
  const lowerName = name?.toLowerCase() || "";
  return REAL_HUBS.find(
    h => (h?.name?.toLowerCase() || "") === lowerName ||
         (lowerName === 'bangalore' && (h?.name?.toLowerCase() || "") === 'bengaluru') ||
         (lowerName === 'bengaluru' && (h?.name?.toLowerCase() || "") === 'bangalore')
  );
};


export default function IndiaMapSimulation({ onSelectRoute }: IndiaMapSimulationProps) {
  const [selectedHub, setSelectedHub] = useState<string | null>(null);
  const [activeRouteIndex, setActiveRouteIndex] = useState(0);
  const [emptyMilesSaved, setEmptyMilesSaved] = useState(148293);

  // GeoJSON state loaders
  const [geoData, setGeoData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Interaction Hover UI States
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [hoveredHub, setHoveredHub] = useState<any | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Secondary continuous ambient state runs
  const stateToStateRuns = [
    { from: 'Delhi', to: 'Mumbai', dur: '10s', delay: '0s', id: 'run-1', color: '#121212' },
    { from: 'Mumbai', to: 'Bengaluru', dur: '8s', delay: '2s', id: 'run-2', color: '#FFC107' },
    { from: 'Bengaluru', to: 'Chennai', dur: '6s', delay: '4s', id: 'run-3', color: '#131313' },
    { from: 'Kolkata', to: 'Vijayawada', dur: '12s', delay: '1s', id: 'run-4', color: '#FFC107' },
    { from: 'Jaipur', to: 'Ahmedabad', dur: '7s', delay: '3s', id: 'run-5', color: '#121212' },
    { from: 'Hyderabad', to: 'Mumbai', dur: '9s', delay: '1.5s', id: 'run-6', color: '#FFC107' },
  ];

  // Active highlighted routes to cycle through
  const routesToAnimate = [
    { from: 'Kolkata', to: 'Rourkela', status: 'Return Load Active', distance: '680 km', item: 'Steel Rails' },
    { from: 'Chennai', to: 'Bengaluru', status: 'Return Load Booked', distance: '350 km', item: 'Electric Parts' },
    { from: 'Jaipur', to: 'Delhi', status: 'En Route', distance: '270 km', item: 'Handicrafts' },
    { from: 'Mumbai', to: 'Ahmedabad', status: 'Matching Load', distance: '530 km', item: 'Textiles' },
  ];

  // Time progress t between [0, 1] for truck position interpolation
  const [t, setT] = useState(0);

  // 1. Fetch real custom GeoJSON boundaries of India from the public folder
  useEffect(() => {
    let isMounted = true;
    async function loadIndiaGeoJson() {
      try {
        const res = await fetch('/maps/india-composite.geojson');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (isMounted) {
          setGeoData(data);
          setLoading(false);
        }
      } catch (err) {
        console.warn("Failed to load /maps/india-composite.geojson:", err);
        // Completed loading without error, state renderer will fall back to LOCAL_FALLBACK_GEOJSON
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    loadIndiaGeoJson();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Active route automatic animation loop
  useEffect(() => {
    const routeInterval = setInterval(() => {
      setActiveRouteIndex((prev) => (prev + 1) % routesToAnimate.length);
      setEmptyMilesSaved((prev) => prev + Math.floor(Math.random() * 8) + 1);
    }, 9000);
    return () => clearInterval(routeInterval);
  }, [routesToAnimate.length]);

  // 3. Smooth geodesic path interpolation animation frame setup
  useEffect(() => {
    let animFrame: number;
    let lastTime = performance.now();
    const duration = 6000; // 6 seconds for truck transit loop

    const cycleAnimation = (now: number) => {
      const elapsed = now - lastTime;
      const progress = (elapsed % duration) / duration;
      setT(progress);
      animFrame = requestAnimationFrame(cycleAnimation);
    };

    animFrame = requestAnimationFrame(cycleAnimation);
    return () => cancelAnimationFrame(animFrame);
  }, [activeRouteIndex]);

  const currentRoute = routesToAnimate[activeRouteIndex];
  
  // D3 Map projection configuration for Republic of India
  const width = 450;
  const height = 485;

  const PROJECTION_CONFIG = {
    scale: 810,
    center: [80.0, 22.5] as [number, number]
  };

  const projection = d3.geoMercator()
    .center(PROJECTION_CONFIG.center)
    .scale(PROJECTION_CONFIG.scale)
    .translate([width / 2, height / 2 - 10]);

  // Mouse move handler for tracking absolute client positions for rendering HTML overlay tooltips
  const handleMouseMoveRelative = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // Translate client mouse location to localized internal container coords
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  // Helper curve drawer connecting projected hub stations
  const getCorridorArcD = (hub1: typeof REAL_HUBS[0], hub2: typeof REAL_HUBS[0]) => {
    const p1 = projection([hub1.lng, hub1.lat]) || [0, 0];
    const p2 = projection([hub2.lng, hub2.lat]) || [0, 0];
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const dr = Math.sqrt(dx * dx + dy * dy) * 1.35; // Curvature factor
    return `M ${p1[0]} ${p1[1]} A ${dr} ${dr} 0 0 1 ${p2[0]} ${p2[1]}`;
  };

  // Interpolated tracking details for primary truck voyage
  const startGeo = getHubByName(currentRoute.from);
  const endGeo = getHubByName(currentRoute.to);

  let truckX = 0;
  let truckY = 0;
  let truckAngle = 0;

  if (startGeo && endGeo) {
    const pStart = projection([startGeo.lng, startGeo.lat]) || [0, 0];
    const pEnd = projection([endGeo.lng, endGeo.lat]) || [0, 0];

    // Compute arched control point for interpolation (matches the visual arc perfectly)
    const dx = pEnd[0] - pStart[0];
    const dy = pEnd[1] - pStart[1];
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Use standard SVG geometry calculations to compute arc coordinate at parameter t
    const latLngInterpolator = d3.interpolate([startGeo.lng, startGeo.lat], [endGeo.lng, endGeo.lat]);
    const currentLatLng = latLngInterpolator(t) as [number, number];
    const projPos = projection(currentLatLng) || [0, 0];
    
    // Add subtle structural sag curvature to represent realistic shipping lanes on flat mappings
    const centerOffset = Math.sin(t * Math.PI) * (dist * 0.11);
    const normalX = -dy / dist;
    const normalY = dx / dist;

    truckX = projPos[0] + normalX * centerOffset;
    truckY = projPos[1] + normalY * centerOffset;

    // Direct dynamic tangent calculations for rotating truck along path direction heads
    const nextLatLng = latLngInterpolator(Math.min(1, t + 0.005)) as [number, number];
    const nextProj = projection(nextLatLng) || [0, 0];
    const nextOffset = Math.sin(Math.min(1, t + 0.005) * Math.PI) * (dist * 0.11);
    const nextX = nextProj[0] + normalX * nextOffset;
    const nextY = nextProj[1] + normalY * nextOffset;

    truckAngle = Math.atan2(nextY - truckY, nextX - truckX) * (180 / Math.PI);
  }

  return (
    <div className="bg-[#fcfcfc] border-2 border-[#121212] rounded-lg p-6 relative overflow-hidden flex flex-col justify-between h-[510px] lg:h-[550px] shadow-sm select-none">
      <style>{`
        @keyframes routeGlowPulse {
          0% {
            stroke-width: 2px;
            opacity: 0.35;
            filter: drop-shadow(0 0 2px rgba(255, 193, 7, 0.5));
          }
          50% {
            stroke-width: 8px;
            opacity: 0.9;
            filter: drop-shadow(0 0 8px rgba(255, 193, 7, 0.95));
          }
          100% {
            stroke-width: 2px;
            opacity: 0.35;
            filter: drop-shadow(0 0 2px rgba(255, 193, 7, 0.5));
          }
        }
        .active-route-pulse-glow {
          animation: routeGlowPulse 1.4s infinite ease-in-out;
        }
      `}</style>
      
      {/* Dynamic backdrop grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,193,7,0.06),transparent_70%)] pointer-events-none" />

      {/* Map Header telemetry panel */}
      <div className="flex justify-between items-start z-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[#121212] font-black uppercase tracking-widest text-[9px] bg-[#FFC107] px-2 py-0.5 rounded-sm">National Telemetry</span>
            {!geoData && !loading && (
              <span className="text-zinc-600 font-extrabold text-[8px] uppercase tracking-wider bg-zinc-200/60 px-1.5 rounded-xs flex items-center gap-1">
                <AlertCircle className="w-2.5 h-2.5 text-zinc-700" /> Offline Fallback Mesh
              </span>
            )}
          </div>
          <h3 className="text-[#121212] text-lg font-black uppercase tracking-tight mt-1.5 flex items-center gap-2">
            Live Shipping Corridor Map
          </h3>
        </div>
        <div className="bg-white border-2 border-[#121212] rounded-sm p-2 text-right shadow-sm">
          <p className="text-[9px] text-[#121212]/50 font-black uppercase tracking-wider">Empty Miles Saved</p>
          <p className="text-sm font-mono font-black text-[#121212]">{emptyMilesSaved.toLocaleString()} km</p>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2">
          <RefreshCw className="w-8 h-8 text-[#FFC107] animate-spin" />
          <span className="text-xs font-black uppercase text-[#121212]/70 tracking-widest">Compiling GIS Boundaries...</span>
        </div>
      ) : (
        <div 
          onMouseMove={handleMouseMoveRelative} 
          className="flex-1 w-full relative flex items-center justify-center my-2 overflow-hidden"
        >
          {/* React Simple Maps Map Engine Container */}
          <ComposableMap
            projection="geoMercator"
            projectionConfig={{
              scale: PROJECTION_CONFIG.scale,
              center: PROJECTION_CONFIG.center
            }}
            width={width}
            height={height}
            className="w-full h-full max-w-[430px] outline-none"
          >
            {/* Ambient Background Grid Radar Scan */}
            <circle
              cx={width / 2}
              cy={height / 2}
              r="170"
              fill="none"
              stroke="rgba(18, 18, 18, 0.03)"
              strokeWidth="0.5"
              strokeDasharray="4,4"
              className="pointer-events-none"
            />
            <circle
              cx={width / 2}
              cy={height / 2}
              r="90"
              fill="none"
              stroke="rgba(255, 193, 7, 0.12)"
              strokeWidth="0.8"
              className="animate-pulse pointer-events-none"
            />

            {/* Geographical boundary polygons loaded dynamically */}
            <Geographies geography={geoData || LOCAL_FALLBACK_GEOJSON}>
              {({ geographies }) =>
                geographies.map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={hoveredState ? 'rgba(255, 193, 7, 0.08)' : 'rgba(18, 18, 18, 0.02)'}
                    stroke={hoveredState ? '#121212' : 'rgba(18, 18, 18, 0.18)'}
                    strokeWidth={hoveredState ? '1.2' : '0.65'}
                    className="transition-all duration-300 cursor-cell outline-none focus:outline-none"
                    style={{
                      default: { outline: "none" },
                      hover: { fill: "rgba(255, 193, 7, 0.08)", stroke: "#121212", strokeWidth: "1.2", outline: "none" },
                      pressed: { fill: "rgba(255, 193, 7, 0.12)", outline: "none" }
                    }}
                    onMouseEnter={() => setHoveredState("Republic of India")}
                    onMouseLeave={() => setHoveredState(null)}
                  />
                ))
              }
            </Geographies>

            {/* Background Highway Corridors Paths connecting metropolitan hubs */}
            {REAL_CORRIDORS.map((cor, cIdx) => {
              return (
                <g key={`corridor-group-${cIdx}`} className="pointer-events-none">
                  {cor.stops.map((stop, sIdx) => {
                    if (sIdx === cor.stops.length - 1) return null;
                    const hubStart = getHubByName(stop);
                    const hubEnd = getHubByName(cor.stops[sIdx + 1]);
                    if (!hubStart || !hubEnd) return null;

                    const curveArc = getCorridorArcD(hubStart, hubEnd);

                    return (
                      <path
                        key={`corridor-arc-${cIdx}-${sIdx}`}
                        d={curveArc}
                        fill="none"
                        stroke={cor.color}
                        strokeWidth="0.65"
                        strokeLinecap="round"
                        opacity="0.16"
                        strokeDasharray={cor.dashArray}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Ambient State-to-State Secondary Continuous Cargo Jets & Trucks */}
            {stateToStateRuns.map((run) => {
              const h1 = getHubByName(run.from);
              const h2 = getHubByName(run.to);
              if (!h1 || !h2) return null;

              const runPath = getCorridorArcD(h1, h2);

              return (
                <g key={`ambient-${run.id}`} className="pointer-events-none select-none">
                  {/* Highway active connection outline */}
                  <path
                    d={runPath}
                    fill="none"
                    stroke="rgba(18, 18, 18, 0.05)"
                    strokeWidth="0.5"
                    strokeLinecap="round"
                  />

                  {/* Tiny animated flowing cargo dot */}
                  <circle r="1.5" fill={run.color === '#121212' ? '#121212' : '#FFC107'}>
                    <animateMotion
                      dur={run.dur}
                      begin={run.delay}
                      repeatCount="indefinite"
                      path={runPath}
                    />
                  </circle>

                  {/* High speed pulse signal */}
                  <circle r="2.4" fill="none" stroke={run.color} strokeWidth="0.25" opacity="0.6" className="animate-ping">
                    <animateMotion
                      dur={run.dur}
                      begin={run.delay}
                      repeatCount="indefinite"
                      path={runPath}
                    />
                  </circle>
                </g>
              );
            })}

            {/* Dynamic visual representations bounds for the PRIMARY Selected highlighted routing corridor */}
            {startGeo && endGeo && (
              <g id="active-voyage-assets">
                {/* Custom glowing pulse element underlay active only when hovered */}
                {hoveredState && (
                  <path
                    d={getCorridorArcD(startGeo, endGeo)}
                    fill="none"
                    stroke="#FFC107"
                    strokeLinecap="round"
                    className="active-route-pulse-glow pointer-events-none"
                  />
                )}

                {/* Visual highway route trajectory */}
                <path
                  d={getCorridorArcD(startGeo, endGeo)}
                  fill="none"
                  stroke="#121212"
                  strokeWidth={hoveredState ? "2.2" : "1.35"}
                  strokeLinecap="round"
                  strokeDasharray="6, 3"
                  opacity="0.8"
                  className={`transition-all duration-300 pointer-events-none ${hoveredState ? "animate-pulse" : ""}`}
                />

                <path
                  d={getCorridorArcD(startGeo, endGeo)}
                  fill="none"
                  stroke="#FFC107"
                  strokeWidth={hoveredState ? "1.2" : "0.6"}
                  strokeLinecap="round"
                  opacity="0.9"
                  className={`transition-all duration-300 pointer-events-none ${hoveredState ? "animate-pulse" : ""}`}
                />

                {/* Radar target overlay pings at Truck origin and destination */}
                {REAL_HUBS.map((hub) => {
                  if (hub.name !== currentRoute.from && hub.name !== currentRoute.to) return null;
                  const [px, py] = projection([hub.lng, hub.lat]) || [0, 0];

                  return (
                    <circle
                      key={`ping-target-${hub.name}`}
                      cx={px}
                      cy={py}
                      r="7.5"
                      fill="none"
                      stroke="#FFC107"
                      strokeWidth="0.4"
                      className="animate-ping pointer-events-none"
                      style={{
                        transformOrigin: `${px}px ${py}px`,
                        animationDuration: '2s'
                      }}
                    />
                  );
                })}

                {/* GEOGRAPHIC INTERPOLATED MOBILE TRUCK SHAPE */}
                <g 
                  transform={`translate(${truckX}, ${truckY}) rotate(${truckAngle})`}
                  className="pointer-events-none"
                >
                  {/* Ambient glowing wave under active truck */}
                  <circle cx="0" cy="0" r="5" fill="none" stroke="#FFC107" strokeWidth="0.5" className="animate-ping" />

                  {/* Mini-Truck Isometric outline box */}
                  <rect x="-3" y="-1.5" width="4.5" height="3" rx="0.4" fill="#121212" stroke="#FFC107" strokeWidth="0.25" />
                  <rect x="1.5" y="-1.1" width="1.6" height="2.2" rx="0.3" fill="#FFC107" />
                  {/* Cargo Wheels */}
                  <circle cx="-1.8" cy="1.6" r="0.5" fill="#121212" />
                  <circle cx="1.6" cy="1.6" r="0.5" fill="#121212" />
                </g>
              </g>
            )}

            {/* Interactive Logistics Station Node circles */}
            {REAL_HUBS.map((hub) => {
              const [cx, cy] = projection([hub.lng, hub.lat]) || [0, 0];
              const isSelected = selectedHub === hub.name;
              const isCurrentRouteNode = currentRoute.from === hub.name || currentRoute.to === hub.name;
              const isCargoHovered = hoveredHub?.name === hub.name;

              return (
                <g
                  key={`city-hub-${hub.name}`}
                  className="cursor-pointer"
                  onClick={() => setSelectedHub(hub.name)}
                  onMouseEnter={() => setHoveredHub(hub)}
                  onMouseLeave={() => setHoveredHub(null)}
                >
                  {/* Larger outer hover bounds circle */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r="8.5"
                    fill="transparent"
                  />

                  {/* Interactive core city nodes overlay */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? '4.5' : isCurrentRouteNode ? '3.5' : isCargoHovered ? '3.5' : '2.2'}
                    fill={isSelected ? '#FFC107' : isCurrentRouteNode ? '#121212' : '#888888'}
                    stroke={isSelected ? '#121212' : isCurrentRouteNode ? '#FFC107' : '#ffffff'}
                    strokeWidth="0.75"
                    className="transition-all duration-300 transform-gpu"
                  />

                  {/* Pulsing state marker */}
                  {isCurrentRouteNode && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="1.2"
                      fill="#FFC107"
                      className="animate-pulse"
                    />
                  )}

                  {/* Typography city text headings */}
                  <text
                    x={cx}
                    y={cy - 6}
                    fontSize="5.2"
                    fontWeight={isSelected || isCurrentRouteNode || isCargoHovered ? '900' : '500'}
                    fill={isSelected ? '#121212' : isCurrentRouteNode ? '#121212' : '#666666'}
                    textAnchor="middle"
                    className="pointer-events-none tracking-tight font-sans select-none"
                    style={{
                      textShadow: '0 1px 1px white, 0 -1px 1px white'
                    }}
                  >
                    {hub.name}
                  </text>
                </g>
              );
            })}
          </ComposableMap>

          {/* DYNAMIC METRIC TOOLTIP (STATE MOUSE HOVER OVERLAY) */}
          {hoveredState && !hoveredHub && (
            <div
              className="absolute bg-[#121212] text-white text-[10px] p-2.5 rounded-md border border-[#FFC107] shadow-xl pointer-events-none z-30 flex flex-col gap-1 duration-150"
              style={{ left: mousePos.x + 13, top: mousePos.y + 13 }}
            >
              <div className="flex items-center gap-1.5 border-b border-white/20 pb-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFC107] animate-pulse" />
                <span className="font-black uppercase tracking-wider text-[11px] font-sans">{hoveredState}</span>
              </div>
              <div className="flex flex-col gap-0.5 font-sans leading-relaxed">
                <span className="text-white/60 font-medium">Logistics Activity: <strong className="text-white font-black font-mono">94.8%</strong></span>
                <span className="text-white/60 font-medium">Active Fleet: <strong className="text-[#FFC107] font-black font-mono">318 Vehicles</strong></span>
                <span className="text-white/60 font-medium">Clearance Rate: <strong className="text-white font-black font-mono">100%</strong></span>
              </div>
            </div>
          )}

          {/* DYNAMIC STATION METRIC TOOLTIP (CITY MOUSE HOVER OVERLAY) */}
          {hoveredHub && (
            <div
              className="absolute bg-white text-[#121212] text-[10px] p-3 rounded-md border-2 border-[#121212] shadow-2xl pointer-events-none z-40 flex flex-col gap-1 w-44 duration-150"
              style={{ left: mousePos.x + 15, top: mousePos.y - 45 }}
            >
              <div className="flex items-center gap-1.5 border-b border-[#121212]/20 pb-1">
                <MapPin className="w-3.5 h-3.5 text-[#121212] fill-[#FFC107]" />
                <span className="font-black uppercase tracking-tight text-[11px] font-sans">{hoveredHub.name} Hub</span>
              </div>
              <div className="flex flex-col gap-0.5 font-sans">
                <span className="text-black/60 font-medium">Capacity Utilized: <strong className="text-black font-black font-mono">{hoveredHub.capacity}</strong></span>
                <span className="text-black/60 font-medium">Zones Served: <strong className="text-black font-black font-mono">{hoveredHub.state}</strong></span>
                <span className="text-black/60 font-medium">Active Fleet count: <strong className="text-[#FFC107] font-extrabold bg-[#121212] px-1 rounded-xs font-mono">{hoveredHub.activeVehicles}</strong></span>
              </div>
            </div>
          )}

          {/* Interactive Hub Detail modal when Node clicked */}
          {selectedHub && (
            <div className="absolute bottom-2 left-2 right-2 bg-white border-2 border-[#121212] rounded-lg p-3 flex justify-between items-center shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-300 z-10">
              <div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="text-[#121212] w-3.5 h-3.5 fill-[#FFC107]" />
                  <h4 className="text-[#121212] text-xs font-black uppercase tracking-tight font-sans">{selectedHub} Logistics Hub</h4>
                </div>
                <p className="text-[10px] text-black/60 mt-1 font-sans">
                  Connected to{' '}
                  {INITIAL_RETURN_TRIPS.filter(
                    (t) => t.currentLocation.includes(selectedHub) || t.destination.includes(selectedHub)
                  ).length + 3}{' '}
                  matching return fleet trips today
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (onSelectRoute) {
                      onSelectRoute(selectedHub, 'Bengaluru');
                    }
                  }}
                  className="bg-[#121212] hover:bg-[#FFC107] hover:text-[#121212] text-white text-[9px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-sm transition-colors flex items-center gap-1 cursor-pointer font-sans"
                >
                  <Navigation className="w-2.5 h-2.5" /> Set Origin
                </button>
                <button
                  onClick={() => setSelectedHub(null)}
                  className="text-black/50 hover:text-black text-[9px] uppercase tracking-wider font-bold px-1 font-sans cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Active Voyage Card displaying live geodesic truck telemetry */}
      <div className="bg-white border-2 border-[#121212] rounded-lg p-3 flex items-center justify-between z-10 backdrop-blur-sm shadow-md mt-1">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#FFC107]/10 border border-[#FFC107]/20 text-[#121212] rounded-lg">
            <Truck className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[#121212] font-black uppercase text-xs font-sans">{currentRoute.from === 'Bangalore' ? 'Bengaluru' : currentRoute.from}</span>
              <span className="text-black text-[10px] font-bold font-sans">➔</span>
              <span className="text-[#121212] font-black uppercase text-xs font-sans">{currentRoute.to === 'Bangalore' ? 'Bengaluru' : currentRoute.to}</span>
            </div>
            <p className="text-[10px] text-black/60 mt-0.5 font-sans">
              Cargo: <strong className="text-black font-black uppercase">{currentRoute.item}</strong> • {currentRoute.distance}
            </p>
          </div>
        </div>
        <div className="text-right">
          <span className="inline-block bg-[#121212] text-[#FFC107] text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-sm animate-pulse font-sans">
            {currentRoute.status}
          </span>
          <p className="text-[9px] text-[#121212]/40 mt-1 font-black uppercase tracking-wider font-sans">D3 Geodesic Interpolation</p>
        </div>
      </div>
    </div>
  );
}
