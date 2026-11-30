import React from 'react';
import { Flame, Users, CheckCircle2, ShieldCheck, HeartHandshake } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ImpactBanner() {
  const { impactStats } = useApp();

  return (
    <div className="bg-gradient-to-r from-amber-700 via-amber-800 to-emerald-900 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Problem Statement Header */}
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded-md bg-amber-400 text-amber-950 font-extrabold text-[11px] uppercase tracking-wider">
              MoFPI PS-06
            </span>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-semibold text-amber-100">
                Surplus Food Redistribution Matching Engine
              </span>
            </div>
          </div>

          {/* Impact Counters */}
          <div className="flex items-center gap-6 sm:gap-8 flex-wrap justify-center">
            
            {/* Waste Avoided */}
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/10 text-amber-300">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-amber-200/80 uppercase font-medium">Waste Avoided</div>
                <div className="text-sm font-semibold text-white tabular-nums">
                  {impactStats.wasteAvoidedKg.toFixed(1)} <span className="text-xs font-normal text-amber-300">kg</span>
                </div>
              </div>
            </div>

            {/* Meals Served */}
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/10 text-emerald-300">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-emerald-200/80 uppercase font-medium">Meals Served</div>
                <div className="text-sm font-semibold text-white tabular-nums">
                  {impactStats.mealsServed.toLocaleString()} <span className="text-xs font-normal text-emerald-300">servings</span>
                </div>
              </div>
            </div>

            {/* Verified Deliveries */}
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-white/10 text-teal-300">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] text-teal-200/80 uppercase font-medium">Verified Handshakes</div>
                <div className="text-sm font-semibold text-white tabular-nums">
                  {impactStats.verifiedDeliveries} <span className="text-xs font-normal text-teal-300">closed loops</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
