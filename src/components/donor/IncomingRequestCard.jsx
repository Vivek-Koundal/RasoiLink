import React, { useState } from 'react';
import { 
  Clock, Phone, CheckCircle2, PackageCheck, AlertTriangle, 
  MapPin, ShieldCheck, User, Building2, Eye, Navigation, Flame, Package, Snowflake
} from 'lucide-react';
import TimerBadge from '../common/TimerBadge';
import DonationLogistics from '../common/DonationLogistics';
import { useApp } from '../../context/AppContext';
import { getHaversineDistance } from '../../lib/geo';

export default function IncomingRequestCard({ donation }) {
  const { 
    confirmPickupRequest, 
    declinePickupRequest, 
    markPickedUp,
    registeredNgos
  } = useApp();

  const [isProcessing, setIsProcessing] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const handleConfirm = async () => {
    setIsProcessing(true);
    await confirmPickupRequest(donation.id);
    setIsProcessing(false);
  };

  const handleDecline = async () => {
    setIsProcessing(true);
    await declinePickupRequest(donation.id);
    setIsProcessing(false);
  };

  const handleMarkPickedUp = async () => {
    setIsProcessing(true);
    await markPickedUp(donation.id);
    setIsProcessing(false);
  };

  // Calculate nearby NGOs count within 6km (Anonymous aggregate reach)
  const nearbyNgosCount = registeredNgos.filter(ngo => {
    const dist = getHaversineDistance(donation.latitude, donation.longitude, ngo.latitude, ngo.longitude);
    return dist <= 6.0;
  }).length;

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

  // 5-Stage Stepper mapping
  const stages = [
    { key: 'available', label: '1. Open', num: 1 },
    { key: 'pending_donor_approval', label: '2. 1h Request', num: 2 },
    { key: 'reserved', label: '3. Locked', num: 3 },
    { key: 'picked_up', label: '4. Picked Up', num: 4 },
    { key: 'verified', label: '5. Verified', num: 5 },
  ];

  const getStageIndex = (status) => {
    switch (status) {
      case 'available': return 1;
      case 'pending_donor_approval': return 2;
      case 'reserved': return 3;
      case 'picked_up': return 4;
      case 'verified': return 5;
      default: return 1;
    }
  };

  const currentStageIndex = getStageIndex(donation.status);

  return (
    <div className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden shadow-2xs hover:shadow-sm flex flex-col justify-between ${
      donation.status === 'pending_donor_approval'
        ? 'border-amber-400 ring-2 ring-amber-400/30'
        : donation.status === 'verified'
        ? 'border-teal-200 hover:border-teal-300'
        : 'border-slate-200/90 hover:border-amber-300'
    }`}>
      
      {/* 1. VISUAL HEADER STRIP: Stage Badge + Live Countdown Pill + ID */}
      <div className="p-3.5 sm:p-4 border-b border-slate-100 space-y-2.5">
        
        <div className="flex flex-wrap items-center justify-between gap-2">
          
          {/* Status Badge */}
          {donation.status === 'available' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Stage 1: Open / Available
            </span>
          )}

          {donation.status === 'pending_donor_approval' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-950 border border-amber-400 animate-pulse">
              <Clock className="w-3.5 h-3.5 text-amber-700" />
              Stage 2: 1-Hr Confirmation Window
            </span>
          )}

          {donation.status === 'reserved' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-900 border border-blue-300">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
              Stage 3: Locked (En Route)
            </span>
          )}

          {donation.status === 'picked_up' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-purple-100 text-purple-900 border border-purple-300">
              <PackageCheck className="w-3.5 h-3.5 text-purple-700" />
              Stage 4: Picked Up (48h Proof)
            </span>
          )}

          {donation.status === 'verified' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
              Stage 5: Verified Impact
            </span>
          )}

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400 font-bold">
              #{donation.id.slice(-6)}
            </span>
          </div>

        </div>

        {/* Food Title */}
        {donation.status === 'verified' ? (
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
            <span className="mr-2 inline-flex whitespace-nowrap rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-slate-700">
              {donation.quantity_kg} kg (~{donation.quantity_servings})
            </span>
            {donation.food_name}
          </h3>
        ) : (
          <>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
              {donation.food_name}
            </h3>

            {/* Structured Grid: Quantity + AI Storage Tag + NGO Reach */}
            <div className="grid grid-cols-3 gap-1.5 text-xs pt-0.5">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-2 py-1 flex items-center justify-center text-center">
                <span className="font-mono font-bold text-slate-800 text-[11px]">
                  {donation.quantity_kg} kg (~{donation.quantity_servings})
                </span>
              </div>

              <div className={`border rounded-xl px-2 py-1 flex items-center justify-center gap-1 text-[10px] font-extrabold truncate ${aiTag.color}`}>
                <StorageIcon aria-hidden="true" className="w-3 h-3 shrink-0" />
                <span className="truncate">{aiTag.label}</span>
              </div>

              <div className="bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl px-2 py-1 flex items-center justify-center gap-1 text-[10px] font-bold">
                <Building2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{nearbyNgosCount} NGO{nearbyNgosCount === 1 ? '' : 's'} within 6 km</span>
              </div>
            </div>
          </>
        )}

        {/* Live Shelf-Life Countdown Pill (Stage 1) */}
        {donation.status === 'available' && (
          <div className="pt-0.5">
            <TimerBadge targetDate={donation.pickup_window_deadline} label="AI Safe Shelf-Life" />
          </div>
        )}
        {donation.status === 'available' && <DonationLogistics donation={donation} />}

      </div>

      {/* 2. VISUAL 5-STAGE PROGRESS STEPPER */}
      <div className="px-3.5 sm:px-4 py-2 bg-slate-50/80 border-b border-slate-100">
        <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
          <span>Lifecycle Progress</span>
          <span className="text-slate-600 font-mono font-bold">Step {currentStageIndex} of 5</span>
        </div>

        {/* Stepper Dots & Connectors */}
        <div className="flex items-center justify-between relative px-2">
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
          <div 
            className="absolute top-1/2 left-4 h-0.5 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-300"
            style={{ width: `${((currentStageIndex - 1) / 4) * 85}%` }}
          />

          {stages.map((stage) => {
            const isCompleted = stage.num < currentStageIndex;
            const isCurrent = stage.num === currentStageIndex;

            let circleClass = "bg-white border-2 border-slate-300 text-slate-400";
            if (isCompleted) {
              circleClass = "bg-emerald-600 border-2 border-emerald-600 text-white shadow-2xs";
            } else if (isCurrent) {
              circleClass = donation.status === 'pending_donor_approval'
                ? "bg-amber-600 border-2 border-amber-500 text-white ring-2 ring-amber-200"
                : "bg-emerald-600 border-2 border-emerald-500 text-white ring-2 ring-emerald-100";
            }

            return (
              <div key={stage.key} className="relative z-10 flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-extrabold transition-all ${circleClass}`}>
                  {isCompleted ? '✓' : stage.num}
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

      {/* 3. CONTEXTUAL ACTION FOOTER */}
      <div className="p-3.5 sm:p-4 bg-white">
        
        {/* Stage 1: Available Context */}
        {donation.status === 'available' && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Broadcasting to verified NGO network
            </span>
            <span className="font-mono text-[10px] text-slate-400 truncate max-w-[180px]">
              {donation.address}
            </span>
          </div>
        )}

        {/* Stage 2: Pending Approval */}
        {donation.status === 'pending_donor_approval' && (
          <div className="space-y-2.5 bg-amber-50/80 p-3 rounded-xl border border-amber-300 animate-pulse-fast">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-950 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                NGO Pickup Request Received!
              </span>
              {donation.approval_deadline && (
                <TimerBadge targetDate={donation.approval_deadline} label="Expires" variant="compact" />
              )}
            </div>

            <div className="text-xs bg-white p-2.5 rounded-lg border border-amber-200 flex items-center justify-between gap-2 shadow-2xs">
              <div>
                <p className="font-bold text-slate-900 text-xs">{donation.requested_by_acceptor_name}</p>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                  <span className="font-mono text-slate-700">{donation.requested_by_acceptor_phone}</span>
                  <span>•</span>
                  <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                    <Navigation className="w-2.5 h-2.5" /> ~2.4 km away
                  </span>
                </div>
              </div>

              <a
                href={`tel:${donation.requested_by_acceptor_phone || '+919417288990'}`}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-white flex items-center gap-1 shadow-2xs shrink-0"
              >
                <Phone className="w-3 h-3 text-emerald-400" /> Call
              </a>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                onClick={handleConfirm}
                disabled={isProcessing}
                className="flex-1 py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm (Lock Food)
              </button>
              <button
                onClick={handleDecline}
                disabled={isProcessing}
                className="py-1.5 px-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {/* Stage 3: Reserved */}
        {donation.status === 'reserved' && (
          <div className="space-y-2 bg-blue-50/80 p-3 rounded-xl border border-blue-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-blue-950 flex items-center gap-1.5 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                Locked for {donation.requested_by_acceptor_name}
              </span>
              <span className="text-[9px] bg-blue-100 text-blue-800 font-mono px-1.5 py-0.2 rounded font-bold">
                Vehicle En Route
              </span>
            </div>
            <button
              onClick={handleMarkPickedUp}
              disabled={isProcessing}
              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <PackageCheck className="w-4 h-4" />
              Mark Order Picked Up (Acceptor Arrived)
            </button>
          </div>
        )}

        {/* Stage 4: Picked Up */}
        {donation.status === 'picked_up' && (
          <div className="space-y-1.5 bg-purple-50/70 p-3 rounded-xl border border-purple-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-purple-950 flex items-center gap-1">
                <PackageCheck className="w-3.5 h-3.5 text-purple-600" />
                Handover Completed
              </span>
              {donation.proof_deadline && (
                <TimerBadge targetDate={donation.proof_deadline} label="Proof Deadline" variant="compact" />
              )}
            </div>
            <p className="text-[10px] text-purple-900 leading-tight">
              Food is in transit. NGO has 48 hours to upload community meal photos.
            </p>
          </div>
        )}

        {/* Stage 5: Verified */}
        {donation.status === 'verified' && donation.proof_data && (
          <div className="space-y-1.5 bg-teal-50/70 p-2.5 rounded-xl border border-teal-200">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-teal-950 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                Verified Distribution Proof
              </span>
              <span className="text-[10px] font-mono font-bold text-teal-800 bg-teal-100 px-1.5 py-0.2 rounded">
                +{donation.proof_data.beneficiary_count} Fed
              </span>
            </div>

            <div className="flex items-center gap-2.5 bg-white p-1.5 rounded-lg border border-teal-200/80">
              <div className="relative group cursor-pointer" onClick={() => setShowPhotoModal(true)}>
                <img
                  src={donation.proof_data.photo_url}
                  alt="Verified meal distribution"
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 group-hover:opacity-90"
                />
                <span className="absolute inset-0 bg-black/20 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white">
                  <Eye className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="overflow-hidden text-xs">
                <p className="text-slate-800 font-semibold line-clamp-1 text-[11px]">
                  "{donation.proof_data.distribution_notes}"
                </p>
                <p className="text-[10px] text-teal-700 font-bold">
                  Distributed by {donation.requested_by_acceptor_name || 'Verified NGO'}
                </p>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Proof Photo Zoom Modal */}
      {showPhotoModal && donation.proof_data && (
        <div 
          onClick={() => setShowPhotoModal(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
        >
          <div className="max-w-md w-full bg-white rounded-3xl overflow-hidden p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900">Verified Distribution Proof</h4>
              <button onClick={() => setShowPhotoModal(false)} className="text-xs font-bold text-slate-500">Close</button>
            </div>
            <img 
              src={donation.proof_data.photo_url} 
              alt="Proof full size" 
              className="w-full max-h-80 object-cover rounded-2xl"
            />
            <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl space-y-1">
              <p><strong>Beneficiaries Fed:</strong> {donation.proof_data.beneficiary_count} portions</p>
              <p><strong>Context:</strong> {donation.proof_data.distribution_notes}</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
