import React, { useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { MapPin, ArrowRight } from 'lucide-react';
import {
  acceptorGpsIcon,
  highlightedDonorIcon,
  urgentDonorIcon,
  normalDonorIcon
} from '../../lib/leafletIcons';
import { getHaversineDistance, getPlaceName, estimateDrivingMinutes } from '../../lib/geo';
import { useApp } from '../../context/AppContext';

function clusterDonations(donations, zoom) {
  const validDonations = donations.filter(donation =>
    Number.isFinite(Number(donation.latitude)) &&
    Number.isFinite(Number(donation.longitude))
  );
  const radiusKm = Math.max(0.06, Math.min(5, 0.4 * (2 ** (13 - zoom))));
  const parents = validDonations.map((_, index) => index);
  const findRoot = index => {
    if (parents[index] !== index) parents[index] = findRoot(parents[index]);
    return parents[index];
  };

  for (let first = 0; first < validDonations.length; first += 1) {
    for (let second = first + 1; second < validDonations.length; second += 1) {
      const a = validDonations[first];
      const b = validDonations[second];
      if (getHaversineDistance(a.latitude, a.longitude, b.latitude, b.longitude) <= radiusKm) {
        parents[findRoot(second)] = findRoot(first);
      }
    }
  }

  const groups = new Map();
  validDonations.forEach((donation, index) => {
    const root = findRoot(index);
    const group = groups.get(root) || [];
    group.push(donation);
    groups.set(root, group);
  });

  return Array.from(groups.values()).map(members => ({
    id: members.map(donation => donation.id).join('-'),
    members,
    center: [
      members.reduce((sum, donation) => sum + Number(donation.latitude), 0) / members.length,
      members.reduce((sum, donation) => sum + Number(donation.longitude), 0) / members.length
    ]
  }));
}

function createClusterIcon(count) {
  return L.divIcon({
    className: 'donation-marker-cluster',
    html: `<div style="width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#4338ca;color:white;border:3px solid white;box-shadow:0 3px 12px rgba(15,23,42,.35);font-weight:800;font-size:13px">${count}</div>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21]
  });
}

function DonationMarkers({
  donations,
  onSelectDonation,
  onSelectOnMap,
  selectedDonationId,
  highlightedDonationId,
  now,
  userLocation
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const clusters = useMemo(() => clusterDonations(donations, zoom), [donations, zoom]);

  useMapEvents({
    zoomend: () => setZoom(map.getZoom())
  });

  return clusters.map(cluster => {
    if (cluster.members.length > 1) {
      const bounds = L.latLngBounds(cluster.members.map(donation => [
        donation.latitude,
        donation.longitude
      ]));
      return (
        <Marker
          key={cluster.id}
          position={cluster.center}
          icon={createClusterIcon(cluster.members.length)}
          eventHandlers={{
            click: () => map.fitBounds(bounds, { padding: [40, 40], maxZoom: Math.min(18, zoom + 3) })
          }}
        >
          <Popup>
            <div className="space-y-2 p-1">
              <strong className="text-xs text-slate-900">{cluster.members.length} nearby listings</strong>
              {cluster.members.map(donation => (
                <button
                  key={donation.id}
                  type="button"
                  onClick={() => onSelectOnMap(donation.id)}
                  className="block w-full rounded-lg px-2 py-1 text-left text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  {donation.food_name}
                </button>
              ))}
            </div>
          </Popup>
        </Marker>
      );
    }

    const donation = cluster.members[0];
    const deadlineTime = new Date(donation.pickup_window_deadline).getTime();
    const isUrgent = (deadlineTime - now) / (1000 * 60 * 60) < 2;
    const isHighlighted = donation.id === selectedDonationId || donation.id === highlightedDonationId;
    const icon = isHighlighted
      ? highlightedDonorIcon
      : isUrgent ? urgentDonorIcon : normalDonorIcon;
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
        eventHandlers={{ click: () => onSelectOnMap(donation.id) }}
      >
        <Popup>
          <div className="max-w-[220px] p-1 text-xs font-sans">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                isUrgent
                  ? 'border-rose-200 bg-rose-100 text-rose-800'
                  : 'border-emerald-200 bg-emerald-100 text-emerald-800'
              }`}>
                {isUrgent ? 'URGENT: <2h Left' : 'Safe Window'}
              </span>
              <span className="font-mono font-bold text-slate-700">{distanceKm} km</span>
            </div>
            <strong className="block text-xs leading-snug text-slate-900">{donation.food_name}</strong>
            <p className="mt-1 text-[11px] text-slate-500">By <strong>{donation.donor_org}</strong></p>
            <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-600">
              <span>{donation.quantity_kg} kg (~{donation.quantity_servings} servings)</span>
              <span className="font-semibold text-blue-600">~{drivingMins} min drive</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectDonation(donation.id)}
              className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
            >
              View details <ArrowRight className="size-3" />
            </button>
          </div>
        </Popup>
      </Marker>
    );
  });
}

export default function SurplusFoodMap({
  donations,
  onSelectDonation,
  onSelectOnMap,
  activeRoute = null,
  selectedDonationId = null,
  highlightedDonationId = null
}) {
  const { userLocation, getEffectiveNow } = useApp();
  const now = getEffectiveNow();
  const placeName = getPlaceName(userLocation);
  const coordinates = `${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={13}
        scrollWheelZoom
        className="z-10 h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[userLocation.lat, userLocation.lng]} icon={acceptorGpsIcon}>
          <Popup>
            <div className="p-1 text-xs font-sans">
              <strong className="text-blue-700">{placeName}</strong>
              <p className="mt-0.5 text-slate-500">NGO dispatch base</p>
              <p className="mt-1 font-mono text-[10px] text-slate-400" title={`Coordinates: ${coordinates}`}>
                Coordinates (hover)
              </p>
            </div>
          </Popup>
          <Tooltip direction="top">{coordinates}</Tooltip>
        </Marker>

        <DonationMarkers
          donations={donations}
          onSelectDonation={onSelectDonation}
          onSelectOnMap={onSelectOnMap}
          selectedDonationId={selectedDonationId}
          highlightedDonationId={highlightedDonationId}
          now={now}
          userLocation={userLocation}
        />

        {activeRoute?.polyline && (
          <Polyline
            positions={activeRoute.polyline}
            pathOptions={{ color: '#4f46e5', weight: 5, opacity: 0.85, lineJoin: 'round' }}
          />
        )}
      </MapContainer>

      {donations.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 top-1/2 z-20 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white/95 p-4 text-center shadow-lg">
          <MapPin className="mx-auto size-5 text-emerald-600" />
          <p className="mt-1 text-xs font-bold text-slate-800">No listings to map yet</p>
          <p className="text-[10px] text-slate-500">Nearby surplus will appear here.</p>
        </div>
      )}

      <div className="absolute right-3 top-3 z-20 space-y-1 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-xs">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-700">Map legend</div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="size-3 rounded-full border border-white bg-blue-600 shadow-xs" />
          <span>Your location · {placeName}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="size-3 rounded-full border border-white bg-rose-600 shadow-xs" />
          <span>Urgent food (&lt;2h)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="size-3 rounded-full border border-white bg-emerald-600 shadow-xs" />
          <span>Standard food</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700">
          <span className="flex size-4 items-center justify-center rounded-full bg-indigo-700 text-[8px] font-bold text-white">3</span>
          <span>Nearby cluster</span>
        </div>
      </div>
    </div>
  );
}
