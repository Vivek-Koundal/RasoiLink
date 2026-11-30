import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { Clock, MapPin, Utensils, ArrowRight } from 'lucide-react';
import { acceptorGpsIcon, urgentDonorIcon, normalDonorIcon } from '../../lib/leafletIcons';
import { getHaversineDistance, estimateDrivingMinutes } from '../../lib/geo';
import { useApp } from '../../context/AppContext';

export default function SurplusFoodMap({ donations, onSelectDonation, activeRoute = null }) {
  const { userLocation, getEffectiveNow } = useApp();

  const now = getEffectiveNow();

  return (
    <div className="h-full w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative">
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full z-10"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 1. Acceptor Current Location (Blue GPS Pin with pulse) */}
        <Marker position={[userLocation.lat, userLocation.lng]} icon={acceptorGpsIcon}>
          <Popup>
            <div className="text-xs p-1 font-sans">
              <strong className="text-blue-700">Your Current GPS Location</strong>
              <p className="text-slate-500 mt-0.5">NGO Dispatch Base / Volunteer</p>
              <p className="text-[10px] font-mono text-slate-400 mt-1">
                {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              </p>
            </div>
          </Popup>
        </Marker>

        {/* 2. Donor Surplus Food Pins (Color Coded by Urgency) */}
        {donations.map((donation) => {
          if (!donation.latitude || !donation.longitude) return null;

          const deadlineTime = new Date(donation.pickup_window_deadline).getTime();
          const remainingHours = (deadlineTime - now) / (1000 * 60 * 60);
          const isUrgent = remainingHours < 2; // <2 hours = RED, >=2 hours = GREEN
          const icon = isUrgent ? urgentDonorIcon : normalDonorIcon;

          const distanceKm = getHaversineDistance(
            userLocation.lat,
            userLocation.lng,
            donation.latitude,
            donation.longitude
          );
          const drivingMins = estimateDrivingMinutes(distanceKm);

          return (
            <Marker
              key={donation.id}
              position={[donation.latitude, donation.longitude]}
              icon={icon}
            >
              <Popup>
                <div className="text-xs font-sans p-1 max-w-[220px]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isUrgent 
                        ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}>
                      {isUrgent ? 'URGENT: <2h Left' : 'Safe Window'}
                    </span>
                    <span className="font-mono font-bold text-slate-700">
                      {distanceKm} km
                    </span>
                  </div>

                  <strong className="text-slate-900 block text-xs leading-snug">
                    {donation.food_name}
                  </strong>

                  <p className="text-[11px] text-slate-500 mt-1">
                    By <strong>{donation.donor_org}</strong>
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 mt-2 pt-2 border-t border-slate-100">
                    <span>{donation.quantity_kg} kg (~{donation.quantity_servings} servings)</span>
                    <span className="text-blue-600 font-semibold">~{drivingMins} min drive</span>
                  </div>

                  <button
                    onClick={() => onSelectDonation(donation.id)}
                    className="mt-2.5 w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-xs transition-colors"
                  >
                    View Route & AI Advisor <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* 3. Optional OSRM Road Polyline Overlay if routed */}
        {activeRoute && activeRoute.polyline && (
          <Polyline
            positions={activeRoute.polyline}
            pathOptions={{ color: '#0284c7', weight: 5, opacity: 0.85, lineJoin: 'round' }}
          />
        )}
      </MapContainer>

      {/* Map Legend Floating Pill */}
      <div className="absolute top-3 right-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-2 rounded-xl shadow-md border border-slate-200 text-[11px] space-y-1">
        <div className="font-bold text-slate-700 text-[10px] uppercase tracking-wider mb-1">
          Map Legend
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="w-3 h-3 rounded-full bg-blue-600 border border-white shadow-xs"></span>
          <span>Your Location (NGO)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="w-3 h-3 rounded-full bg-rose-600 border border-white shadow-xs"></span>
          <span>Urgent Food (&lt;2h Shelf-Life)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="w-3 h-3 rounded-full bg-emerald-600 border border-white shadow-xs"></span>
          <span>Standard Food (&gt;2h Shelf-Life)</span>
        </div>
      </div>
    </div>
  );
}
