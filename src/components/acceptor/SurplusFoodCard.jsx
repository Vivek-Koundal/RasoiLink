import React from 'react';
import { Clock, MapPin, Navigation, CheckCircle2, AlertTriangle, ArrowRight, ShieldCheck, Building2, Lock, Flame, Package, Snowflake } from 'lucide-react';
import TimerBadge from '../common/TimerBadge';
import DonationLogistics from '../common/DonationLogistics';
import { getHaversineDistance, estimateDrivingMinutes, calculateSmartMatchScore } from '../../lib/geo';
import { useApp } from '../../context/AppContext';

export default function SurplusFoodCard({
  donation,
  onSelectDonation,
  onSelectOnMap,
  onMouseEnter,
  onMouseLeave,
  isHighlighted = false,
  showMapAction = true
}) {
  const { userLocation, getEffectiveNow } = useApp();

  const distanceKm = getHaversineDistance(
    userLocation.lat,
    userLocation.lng,
    donation.latitude,
    donation.longitude
  );

  const drivingMins = estimateDrivingMinutes(distanceKm);
  const smartScore = calculateSmartMatchScore(donation, userLocation);

  const now = getEffectiveNow();
  const deadlineTime = new Date(donation.pickup_window_deadline).getTime();
  const remainingHours = (deadlineTime - now) / (1000 * 60 * 60);
  const isUrgent = remainingHours < 2;

  // Derive quick AI Storage Tag
  const getAiStorageTag = () => {
    const cat = donation.category;
    if (cat === 'Cooked Meal') return { label: 'Hot Box >60°C / Chill 4°C', icon: Flame, color: 'bg-amber-50 text-amber-900 border-amber-300' };
    if (cat === 'Bakery') return { label: 'Dry Airtight Pantry', icon: Package, color: 'bg-orange-50 text-orange-900 border-orange-300' };
    if (cat === 'Raw Ingredients') return { label: 'Cool Perishable (8-12°C)', icon: Snowflake, color: 'bg-blue-50 text-blue-900 border-blue-300' };
    return { label: 'Ambient Sealed Shelf', icon: Package, color: 'bg-slate-50 text-slate-800 border-slate-300' };
  };

  const aiTag = getAiStorageTag();
  const StorageIcon = aiTag.icon;

  // Mask exact address to city/district level for feed privacy
  const getMaskedLocation = (fullAddress) => {
    if (!fullAddress) return 'Phagwara Region (Exact Gate Protected)';
    if (fullAddress.toLowerCase().includes('phagwara')) return 'Phagwara Cluster (Gate Verified)';
    if (fullAddress.toLowerCase().includes('jalandhar')) return 'Jalandhar Cluster (Gate Verified)';
    return 'LPU / Phagwara Corridor (Protected)';
  };

  // 5-Stage Stepper
  const stages = [
    { key: 'available', label: '1. Open', num: 1 },
    { key: 'pending_donor_approval', label: '2. 1h Request', num: 2 },
    { key: 'reserved', label: '3. Locked', num: 3 },
    { key: 'picked_up', label: '4. Picked Up', num: 4 },
    { key: 'verified', label: '5. Verified', num: 5 },
  ];

  return (
    <div
      id={`donation-card-${donation.id}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`bg-white rounded-2xl border transition-all duration-200 hover:shadow-sm flex flex-col justify-between overflow-hidden group ${
        isHighlighted
          ? 'border-indigo-400 ring-2 ring-indigo-200 shadow-md'
          : isUrgent
            ? 'border-rose-400 ring-2 ring-rose-200/50'
            : 'border-slate-200/90 hover:border-emerald-300'
      }`}
    >
      
      {/* 1. VISUAL HEADER STRIP */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 space-y-2">
        
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
              {donation.category}
            </span>
            {donation.is_demo && (
              <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                Demo
              </span>
            )}
            {isUrgent ? (
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-rose-600" />
                Urgent (&lt;2h)
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Safe Window
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Recommended based on distance, freshness, and quantity">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            <span className="text-[11px] font-mono font-black text-slate-800 bg-amber-50 px-2 py-0.2 rounded-md border border-amber-200">
              Match: {smartScore}%
            </span>
          </div>
        </div>

        {/* Food Name */}
        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
          {donation.food_name}
        </h3>

        {/* Donor Organization & Privacy-Protected Location */}
        <div className="text-xs text-slate-500 space-y-0.5">
          <p className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            {donation.donor_org}
          </p>
          <p className="flex items-center gap-1 text-slate-400 text-[11px] font-medium">
            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{getMaskedLocation(donation.address)}</span>
          </p>
        </div>

        {/* Highlighted Metric Grid: Distance/ETA + Capacity + AI Tag */}
        <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
          <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-xl px-2 py-1 text-center">
            <span className="text-[9px] font-bold uppercase text-emerald-800 block">Distance</span>
            <span className="text-xs font-black text-emerald-950 font-mono">
              {distanceKm} km <span className="font-normal text-[10px] text-emerald-700">(~{drivingMins}m)</span>
            </span>
          </div>

          <div className="bg-blue-50/80 border border-blue-200/80 rounded-xl px-2 py-1 text-center">
            <span className="text-[9px] font-bold uppercase text-blue-800 block">Capacity</span>
            <span className="text-xs font-black text-blue-950 font-mono">
              {donation.quantity_kg} kg <span className="font-normal text-[10px] text-blue-700">(~{donation.quantity_servings})</span>
            </span>
          </div>

          <div className={`border rounded-xl px-2 py-1 flex items-center justify-center gap-1 text-[10px] font-extrabold truncate ${aiTag.color}`}>
            <StorageIcon aria-hidden="true" className="w-3 h-3 shrink-0" />
            <span className="truncate">{aiTag.label}</span>
          </div>
        </div>

        {/* Shelf-Life Countdown Pill */}
        <div className="pt-0.5">
          <TimerBadge targetDate={donation.pickup_window_deadline} label="AI Safe Pickup Window" />
        </div>
        <DonationLogistics donation={donation} />

      </div>

      {/* 2. VISUAL 5-STAGE PROGRESS STEPPER */}
      <div className="px-3.5 sm:px-4 py-2 bg-slate-50/80 border-b border-slate-100">
        <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
          <span>5-Stage Lifecycle</span>
          <span className="text-emerald-700 font-mono font-bold">Stage 1: Open</span>
        </div>

        <div className="flex items-center justify-between relative px-2">
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
          <div className="absolute top-1/2 left-4 h-0.5 bg-emerald-500 -translate-y-1/2 z-0 w-0" />

          {stages.map((stage) => {
            const isCurrent = stage.num === 1;
            let circleClass = "bg-white border-2 border-slate-300 text-slate-400";
            if (isCurrent) {
              circleClass = "bg-emerald-600 border-2 border-emerald-500 text-white ring-2 ring-emerald-100";
            }

            return (
              <div key={stage.key} className="relative z-10 flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-extrabold transition-all ${circleClass}`}>
                  {stage.num}
                </div>
                <span className={`text-[8px] font-bold mt-0.5 text-center whitespace-nowrap ${
                  isCurrent ? 'text-slate-900 font-extrabold' : 'text-slate-400'
                }`}>
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. BOTTOM ACTION FOOTER */}
      <div className="p-3.5 sm:p-4 bg-white">
        {showMapAction && onSelectOnMap && (
          <button
            type="button"
            onClick={() => onSelectOnMap(donation.id)}
            className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 transition-colors hover:bg-indigo-100"
          >
            <MapPin className="size-3.5" />
            Show route on map
          </button>
        )}
        <button
          onClick={() => onSelectDonation(donation.id)}
          className="w-full py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-1.5 group-hover:gap-2.5"
        >
          <span>Inspect Route, Address & Call Donor</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform" />
        </button>
      </div>

    </div>
  );
}
