import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { 
  ArrowLeft, Phone, Navigation, Clock, ShieldCheck, Sparkles, 
  AlertTriangle, Thermometer, Truck, Lightbulb, CheckCircle2, 
  MapPin, ExternalLink, Utensils
} from 'lucide-react';
import TimerBadge from '../common/TimerBadge';
import DonationLogistics from '../common/DonationLogistics';
import { useApp } from '../../context/AppContext';
import { getAIStorageAdvice } from '../../lib/aiStorageAdvisor';
import { fetchOSRMDirections, getHaversineDistance, estimateDrivingMinutes } from '../../lib/geo';
import { acceptorGpsIcon, normalDonorIcon, urgentDonorIcon } from '../../lib/leafletIcons';
import { INITIAL_DONATIONS } from '../../lib/initialData';

export default function DonationDetailModal({ donationId, onBack }) {
  const { 
    donations, 
    userLocation, 
    requestPickup, 
    currentUser, 
    getEffectiveNow 
  } = useApp();

  const [aiAdvice, setAiAdvice] = useState(null);
  const [loadingAi, setLoadingAi] = useState(true);
  const [routeData, setRouteData] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(true);
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const donation = donations.find(d => d.id === donationId)
    || INITIAL_DONATIONS.find(d => d.id === donationId);

  // Fetch AI Advice & OSRM road route
  useEffect(() => {
    if (!donation) return;

    let isMounted = true;

    // 1. Fetch AI Storage Guidance
    const loadAi = async () => {
      setLoadingAi(true);
      try {
        const advice = await getAIStorageAdvice({
          foodName: donation.food_name,
          category: donation.category,
          quantityKg: donation.quantity_kg,
          shelfLifeHours: donation.shelf_life_hours
        });
        if (isMounted) setAiAdvice(advice);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoadingAi(false);
      }
    };

    // 2. Fetch OSRM Road Route
    const loadRoute = async () => {
      setLoadingRoute(true);
      try {
        const startCoord = { lat: userLocation.lat, lng: userLocation.lng };
        const endCoord = { lat: donation.latitude, lng: donation.longitude };
        const directions = await fetchOSRMDirections(startCoord, endCoord);
        if (isMounted) setRouteData(directions);
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoadingRoute(false);
      }
    };

    loadAi();
    loadRoute();

    return () => {
      isMounted = false;
    };
  }, [donationId, userLocation]);

  if (!donation) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">Donation not found or already completed</p>
          <button onClick={onBack} className="text-xs font-semibold text-emerald-600">
            Return to Feed
          </button>
        </div>
      </div>
    );
  }

  const now = getEffectiveNow();
  const deadlineTime = new Date(donation.pickup_window_deadline).getTime();
  const isUrgent = (deadlineTime - now) < (2 * 60 * 60 * 1000);

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${donation.latitude},${donation.longitude}`;

  const handleRequestPickup = async () => {
    if (donation.is_demo) return;
    setIsRequesting(true);
    try {
      const requested = await requestPickup(donation.id);
      if (requested) setRequestSubmitted(true);
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Available Feed
          </button>

          <span className="text-xs font-bold text-slate-500 font-mono">
            Listing ID: #{donation.id.slice(-6)}
          </span>
        </div>

        {/* Handshake Success Alert */}
        {requestSubmitted && (
          <div className="bg-amber-500/15 border-2 border-amber-400 rounded-2xl p-5 flex items-start gap-4 animate-fadeIn">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-amber-950">
                Stage 2 Initiated: 1-Hour Mutual Handshake Window Started!
              </h4>
              <p className="text-xs text-amber-900 leading-relaxed">
                We've notified <strong>{donation.donor_org}</strong>. A 1-hour confirmation timer is live on their dashboard. Once they confirm, the listing is locked exclusively for you. Please coordinate via direct call!
              </p>
            </div>
          </div>
        )}

        {/* Main Grid: Details (Left) + Route & AI Advisor (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Food Specs & Contact (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Overview Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                  {donation.category}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Status: <strong className="text-emerald-700 capitalize">{donation.status}</strong>
                </span>
              </div>

              <div>
                <h1 className="text-xl font-bold text-slate-900 leading-snug">
                  {donation.food_name}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Offered by <strong className="text-slate-800">{donation.donor_org}</strong>
                </p>
              </div>

              {/* Quantity Metric Badges */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Net Weight</div>
                  <div className="text-base font-extrabold text-slate-900 font-mono">
                    {donation.quantity_kg} <span className="text-xs font-normal text-slate-500">kg</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Servings Capacity</div>
                  <div className="text-base font-extrabold text-slate-900 font-mono">
                    ~{donation.quantity_servings} <span className="text-xs font-normal text-slate-500">meals</span>
                  </div>
                </div>
              </div>

              {/* Shelf-Life Live Timer */}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Remaining Shelf-Life
                </label>
                <TimerBadge targetDate={donation.pickup_window_deadline} />
              </div>
              <DonationLogistics donation={donation} />

              {/* Notes */}
              {donation.notes && (
                <div className="text-xs text-slate-600 bg-amber-50/50 p-3 rounded-xl border border-amber-100">
                  <span className="font-bold text-amber-900 block mb-0.5">Kitchen Handling Notes:</span>
                  {donation.notes}
                </div>
              )}

              {/* Donor Contact Card */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    Direct Donor Contact
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    Verified
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-slate-800">{donation.donor_name}</p>
                  <p className="font-mono text-slate-600">{donation.donor_phone}</p>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 pt-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    {donation.address}
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <a
                    href={`tel:${donation.donor_phone}`}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Donor ({donation.donor_phone})
                  </a>

                  {donation.is_demo ? (
                    <p className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-[11px] font-medium text-violet-800">
                      Demo listing — pickup requests are disabled for sample data.
                    </p>
                  ) : donation.status === 'available' && !requestSubmitted && (
                    <button
                      onClick={handleRequestPickup}
                      disabled={isRequesting}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-md shadow-emerald-600/25"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isRequesting ? 'Triggering Handshake...' : 'Accepted / Request Pickup (Stage 2)'}
                    </button>
                  )}
                </div>
              </div>

            </div>

          </div>

          {/* Right Column: OSRM Route Map + AI Storage Advisor (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* OSRM Road Route Card */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Live OSRM Road Distance & Navigation
                  </h3>
                </div>

                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline"
                >
                  Open in Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Transit Metrics Bar */}
              <div className="grid grid-cols-2 gap-3 bg-blue-50/70 p-3 rounded-2xl border border-blue-200/70">
                <div>
                  <span className="text-[10px] text-blue-800/80 font-bold uppercase">Road Distance</span>
                  <div className="text-base font-extrabold text-blue-950 font-mono">
                    {loadingRoute ? 'Calculating...' : `${routeData?.distanceKm || 0} km`}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] text-blue-800/80 font-bold uppercase">Estimated Driving ETA</span>
                  <div className="text-base font-extrabold text-blue-950 font-mono">
                    {loadingRoute ? 'Calculating...' : `~${routeData?.durationMins || 5} mins`}
                  </div>
                </div>
              </div>

              {/* Leaflet Map with Polyline */}
              <div className="h-64 w-full rounded-2xl overflow-hidden border border-slate-200 relative">
                <MapContainer
                  center={[
                    (userLocation.lat + donation.latitude) / 2,
                    (userLocation.lng + donation.longitude) / 2
                  ]}
                  zoom={12}
                  scrollWheelZoom={false}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {/* Acceptor Marker */}
                  <Marker position={[userLocation.lat, userLocation.lng]} icon={acceptorGpsIcon}>
                    <Popup>Your NGO Location</Popup>
                  </Marker>

                  {/* Donor Marker */}
                  <Marker 
                    position={[donation.latitude, donation.longitude]} 
                    icon={isUrgent ? urgentDonorIcon : normalDonorIcon}
                  >
                    <Popup>{donation.donor_org}</Popup>
                  </Marker>

                  {/* OSRM Route Polyline */}
                  {routeData && routeData.polyline && (
                    <Polyline
                      positions={routeData.polyline}
                      pathOptions={{ color: '#0284c7', weight: 5, opacity: 0.85 }}
                    />
                  )}
                </MapContainer>
              </div>
            </div>

            {/* ======================================================== */}
            {/* AI STORAGE & HANDLING ADVISOR (FSSAI / MoFPI STANDARDS) */}
            {/* ======================================================== */}
            <div className="bg-gradient-to-br from-amber-50/70 via-white to-emerald-50/60 rounded-3xl border border-amber-200/80 p-5 shadow-sm space-y-4">
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      AI Food Safety & Cold-Chain Advisor
                    </h3>
                    <p className="text-[10px] text-slate-500">MoFPI Safe Redistribution Protocol</p>
                  </div>
                </div>

                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold border border-amber-200">
                  {aiAdvice?.source === 'gemini-ai' ? 'Gemini AI' : 'FSSAI Rules Engine'}
                </span>
              </div>

              {loadingAi ? (
                <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-500 animate-ping"></span>
                  Analyzing food composition and thermal guidelines...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  
                  {/* 1. Storage Type */}
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-700 font-bold text-[11px] uppercase">
                      <Thermometer className="w-3.5 h-3.5" />
                      1. Preferred Storage Type
                    </div>
                    <p className="text-slate-800 font-semibold leading-relaxed">
                      {aiAdvice?.preferredStorageType}
                    </p>
                  </div>

                  {/* 2. Safe Transit Window */}
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-blue-700 font-bold text-[11px] uppercase">
                      <Truck className="w-3.5 h-3.5" />
                      2. Safe Transit Window
                    </div>
                    <p className="text-slate-800 font-semibold leading-relaxed">
                      {aiAdvice?.safeTransitWindow}
                    </p>
                  </div>

                  {/* 3. Spoilage Prevention Tip */}
                  <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-1 sm:col-span-2">
                    <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px] uppercase">
                      <Lightbulb className="w-3.5 h-3.5" />
                      3. Spoilage Prevention Tip
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {aiAdvice?.spoilagePreventionTip}
                    </p>
                  </div>

                  {/* 4. Critical HACCP Note */}
                  {aiAdvice?.criticalHACCPNote && (
                    <div className="bg-rose-50 p-3 rounded-2xl border border-rose-200 sm:col-span-2 text-[11px] text-rose-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">HACCP Critical Safety Check:</strong>
                        {aiAdvice.criticalHACCPNote}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
