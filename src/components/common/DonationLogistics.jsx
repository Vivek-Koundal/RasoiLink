import React from 'react';
import { Snowflake, Truck } from 'lucide-react';

export default function DonationLogistics({ donation }) {
  const storageWay = typeof donation.storage_way === 'string' ? donation.storage_way.trim() : '';
  const transportationWay = typeof donation.transportation_way === 'string'
    ? donation.transportation_way.trim()
    : '';

  if (!storageWay && !transportationWay) return null;

  return (
    <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
      {storageWay && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-2.5 py-2 text-[10px] leading-relaxed text-sky-950">
          <p className="mb-0.5 flex items-center gap-1 font-bold uppercase tracking-wide">
            <Snowflake className="size-3 text-sky-700" aria-hidden="true" />
            Storage
          </p>
          <p>{storageWay}</p>
        </div>
      )}
      {transportationWay && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-[10px] leading-relaxed text-amber-950">
          <p className="mb-0.5 flex items-center gap-1 font-bold uppercase tracking-wide">
            <Truck className="size-3 text-amber-700" aria-hidden="true" />
            NGO transport
          </p>
          <p>{transportationWay}</p>
        </div>
      )}
    </div>
  );
}
