import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { PlusCircle, Clock, MapPin, AlertCircle, Building2, Phone, Check, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getHaversineDistance } from '../../lib/geo';
import { draggableDonorPin, ngoStationIcon } from '../../lib/leafletIcons';

// Subcomponent to capture map click and update pin coordinates
function LocationPickerMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  const markerRef = useRef(null);

  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker != null) {
        const latLng = marker.getLatLng();
        setPosition({ lat: latLng.lat, lng: latLng.lng });
      }
    },
  };

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={[position.lat, position.lng]}
      ref={markerRef}
      icon={draggableDonorPin}
    >
      <Popup>
        <div className="text-xs font-sans">
          <strong className="text-amber-700">Food Pickup Location</strong>
          <p className="text-slate-500 mt-0.5">Drag marker or tap map to adjust exact gate/kitchen location.</p>
        </div>
      </Popup>
    </Marker>
  );
}

export default function PostFoodForm({ onDone, onCancel }) {
  const {
    currentUser,
    userLocation,
    postDonation,
    registeredNgos,
    showAuthAlert,
    isSharedDataEnabled
  } = useApp();

  const [formData, setFormData] = useState({
    food_name: '',
    category: 'Cooked Meal',
    quantity_kg: '25',
    quantity_servings: '70',
    shelf_life_hours: '3.5',
    notes: 'Prepared fresh for banquet buffet. Packed in insulated thermal boxes.',
    contact_phone: currentUser.phone || '+91 98140 22345',
    address: currentUser.address || 'GT Road, Phagwara, Punjab'
  });

  const [pinCoords, setPinCoords] = useState({
    lat: currentUser.latitude || userLocation.lat || 31.2589,
    lng: currentUser.longitude || userLocation.lng || 75.7122
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);

  // Compute live nearby NGOs relative to current pin
  const nearbyNgosWithDistance = registeredNgos.map(ngo => {
    const dist = getHaversineDistance(pinCoords.lat, pinCoords.lng, ngo.latitude, ngo.longitude);
    return { ...ngo, distanceKm: dist };
  }).sort((a, b) => a.distanceKm - b.distanceKm);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.food_name.trim()) return;

    setIsSubmitting(true);
    try {
      const donation = await postDonation({
        ...formData,
        latitude: pinCoords.lat,
        longitude: pinCoords.lng
      });
      if (!donation) return;
      setSuccessMessage(true);
      setTimeout(() => {
        if (onDone) onDone();
      }, 900);
    } catch (err) {
      console.error(err);
      showAuthAlert(`Food listing could not be posted: ${err.message || 'Please try again.'}`, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="post-food-form bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Form Header */}
      <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-white/20">
            <PlusCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Share surplus food</h2>
            <p className="text-xs text-amber-100">Add pickup details so nearby community partners can respond.</p>
          </div>
        </div>
        {onCancel && (
          <button
            onClick={onCancel}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-black/20 hover:bg-black/30 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {successMessage ? (
        <div className="p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Food listing saved.</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {isSharedDataEnabled
              ? 'Nearby community partners can now see your listing and request a pickup.'
              : 'This listing is saved only in this browser and is not visible on other devices.'}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Inputs Column (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Food Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  What food is available? *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shahi Paneer, Dal Makhani & 100 Butter Rotis"
                  value={formData.food_name}
                  onChange={e => setFormData({ ...formData, food_name: e.target.value })}
                  className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Category & Quantity Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                  >
                    <option value="Cooked Meal">Cooked Meal</option>
                    <option value="Raw Ingredients">Raw Ingredients</option>
                    <option value="Bakery">Bakery & Breads</option>
                    <option value="Packaged">Packaged Goods</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    required
                    value={formData.quantity_kg}
                    onChange={e => {
                      const kg = parseFloat(e.target.value) || 0;
                      setFormData({ 
                        ...formData, 
                        quantity_kg: e.target.value,
                        quantity_servings: String(Math.round(kg * 2.8))
                      });
                    }}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Est. Servings *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.quantity_servings}
                    onChange={e => setFormData({ ...formData, quantity_servings: e.target.value })}
                    className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* Shelf-Life & Contact Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Safe Shelf-Life Window (Hours) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="72"
                      required
                      value={formData.shelf_life_hours}
                      onChange={e => setFormData({ ...formData, shelf_life_hours: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                    />
                    <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Cooked food should be collected within four hours at room temperature.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Direct Contact Phone *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      value={formData.contact_phone}
                      onChange={e => setFormData({ ...formData, contact_phone: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Acceptor NGO will call before triggering handshake.
                  </span>
                </div>
              </div>

              {/* Pickup Address & Storage Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pickup Location & Gate Instructions
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Back Kitchen Receiving Bay, Gate No. 2, Haveli Phagwara"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Preparation & Packaging Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Food kept in insulated cambros at 65°C. Clean containers required for transfer."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

            </div>

            {/* Right Map & Proximity Column (5 Cols) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-600" />
                  Set the pickup location
                </label>
                <span className="text-[10px] font-mono text-slate-500">
                  {pinCoords.lat.toFixed(4)}, {pinCoords.lng.toFixed(4)}
                </span>
              </div>

              {/* Leaflet Map Preview */}
              <div className="h-56 w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative">
                <MapContainer
                  center={[pinCoords.lat, pinCoords.lng]}
                  zoom={13}
                  scrollWheelZoom={false}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <LocationPickerMarker position={pinCoords} setPosition={setPinCoords} />
                  
                  {/* Show nearby registered NGOs as blue reference markers */}
                  {nearbyNgosWithDistance.map(ngo => (
                    <Marker
                      key={ngo.id}
                      position={[ngo.latitude, ngo.longitude]}
                      icon={ngoStationIcon}
                    >
                      <Popup>
                        <div className="text-xs">
                          <strong>{ngo.name}</strong>
                          <p className="text-slate-500">Distance: {ngo.distanceKm} km</p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>

              {/* Real-time Nearby NGOs Radar */}
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-emerald-600" />
                    Nearby community partners
                  </span>
                  <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 px-1.5 py-0.5 rounded">
                    Active
                  </span>
                </div>
                <div className="space-y-1.5">
                  {nearbyNgosWithDistance.slice(0, 3).map(ngo => (
                    <div key={ngo.id} className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                      <div className="truncate max-w-[170px]">
                        <span className="font-semibold text-slate-800 text-[11px]">{ngo.name}</span>
                        <p className="text-[10px] text-slate-500">{ngo.capacity}</p>
                      </div>
                      <span className="text-[11px] font-bold font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        {ngo.distanceKm} km
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-md shadow-amber-600/20 transition-all flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              {isSubmitting ? 'Sharing...' : 'Share food listing'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
