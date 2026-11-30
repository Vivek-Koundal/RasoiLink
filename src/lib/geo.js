/**
 * Geolocation, Haversine formula, and OSRM Road Routing Utilities
 * Coordinates centered at LPU / Phagwara, Punjab: (31.2554, 75.7049)
 */

export const DEFAULT_COORDINATES = {
  lat: 31.2554,
  lng: 75.7049,
  address: "Lovely Professional University, Phagwara, Punjab"
};

const reverseGeocodeCache = new Map();
let reverseGeocodeQueue = Promise.resolve();
let lastReverseGeocodeAt = 0;

export function getPlaceName(location) {
  const resolvedName = location?.placeName?.trim();
  if (resolvedName) return resolvedName;

  const address = location?.address?.trim();
  if (!address || /^GPS\s*\(/i.test(address)) return 'Nearby area unavailable';
  if (/lovely professional university|\bLPU\b/i.test(address)) return 'LPU Campus';
  if (/phagwara/i.test(address)) return 'Phagwara, Punjab';
  return address.split(',')[0].trim() || 'Phagwara, Punjab';
}

export function reverseGeocodeLocation(location) {
  const { lat, lng } = location;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
    lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return Promise.reject(new Error('Cannot look up a place name for invalid coordinates.'));
  }

  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (reverseGeocodeCache.has(cacheKey)) {
    return Promise.resolve({ ...location, ...reverseGeocodeCache.get(cacheKey) });
  }

  const lookup = async () => {
    const waitMs = Math.max(0, 1000 - (Date.now() - lastReverseGeocodeAt));
    if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, waitMs));
    lastReverseGeocodeAt = Date.now();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    try {
      const params = new URLSearchParams({
        format: 'jsonv2',
        lat: lat.toFixed(5),
        lon: lng.toFixed(5),
        zoom: '16',
        addressdetails: '1'
      });
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
        {
          headers: { 'Accept-Language': 'en' },
          signal: controller.signal
        }
      );
      if (!response.ok) {
        throw new Error(`OpenStreetMap place lookup returned HTTP ${response.status}.`);
      }

      const result = await response.json();
      const address = result.address || {};
      const placeName = [
        address.university,
        address.college,
        address.school,
        address.hospital,
        address.amenity,
        address.neighbourhood,
        address.suburb,
        address.quarter,
        address.road,
        address.village,
        address.town,
        address.city,
        address.city_district,
        address.hamlet,
        address.county,
        result.name
      ].find(name => typeof name === 'string' && name.trim());

      if (!placeName) {
        throw new Error('OpenStreetMap did not return a nearby place name.');
      }

      const region = address.state || address.country;
      const resolved = {
        placeName: placeName.trim(),
        address: [placeName.trim(), region].filter(Boolean).join(', ')
      };
      reverseGeocodeCache.set(cacheKey, resolved);
      return { ...location, ...resolved };
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const pendingLookup = reverseGeocodeQueue.then(lookup);
  reverseGeocodeQueue = pendingLookup.catch(() => {});
  return pendingLookup;
}

/**
 * Calculates straight-line distance in kilometers using the Haversine formula
 */
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) {
    return 0;
  }
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return parseFloat(distance.toFixed(1));
}

/**
 * Estimate driving time based on average urban / highway speed in Punjab (approx 32 km/h)
 */
export function estimateDrivingMinutes(distanceKm) {
  const avgSpeedKmh = 32;
  const minutes = Math.round((distanceKm / avgSpeedKmh) * 60) + 4; // 4 min buffer
  return Math.max(5, minutes);
}

/**
 * Fetch real driving road route, road distance, and ETA using Project OSRM public API
 */
export async function fetchOSRMDirections(startCoord, endCoord) {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${startCoord.lng},${startCoord.lat};${endCoord.lng},${endCoord.lat}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`OSRM HTTP status: ${response.status}`);
    }

    const data = await response.json();
    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const primaryRoute = data.routes[0];
      const distanceKm = parseFloat((primaryRoute.distance / 1000).toFixed(1));
      const durationMins = Math.round(primaryRoute.duration / 60);
      
      // OSRM coordinates are [lng, lat], convert to [lat, lng] for Leaflet Polyline
      const coordinates = primaryRoute.geometry.coordinates.map(coord => [coord[1], coord[0]]);

      return {
        distanceKm,
        durationMins: Math.max(2, durationMins),
        polyline: coordinates,
        isRoadRoute: true
      };
    }
  } catch (err) {
    console.warn('OSRM routing fetch failed or timed out; using Haversine straight-line fallback:', err.message);
  }

  // Graceful fallback if OSRM is offline or blocked
  const dist = getHaversineDistance(startCoord.lat, startCoord.lng, endCoord.lat, endCoord.lng);
  const dur = estimateDrivingMinutes(dist);
  return {
    distanceKm: dist,
    durationMins: dur,
    polyline: [
      [startCoord.lat, startCoord.lng],
      [endCoord.lat, endCoord.lng]
    ],
    isRoadRoute: false
  };
}

/**
 * Browser Geolocation helper with fallback
 */
export function getUserLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(DEFAULT_COORDINATES);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          address: `GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        });
      },
      (err) => {
        console.warn('Browser geolocation denied or unavailable. Using LPU Phagwara default coordinates.', err);
        resolve(DEFAULT_COORDINATES);
      },
      { timeout: 7000, enableHighAccuracy: true }
    );
  });
}

/**
 * Calculate Smart Match Score (0 - 100)
 * Evaluates urgency (remaining shelf-life), proximity (distance), quantity, and category.
 */
export function calculateSmartMatchScore(donation, userCoords) {
  const dist = getHaversineDistance(userCoords.lat, userCoords.lng, donation.latitude, donation.longitude);
  
  // 1. Proximity score (up to 40 pts): 0km = 40, 20km = 0
  const proximityScore = Math.max(0, 40 - (dist * 2));

  // 2. Urgency score (up to 35 pts): less remaining shelf-life = higher urgency
  const now = Date.now();
  const deadline = new Date(donation.pickup_window_deadline).getTime();
  const remainingHours = Math.max(0, (deadline - now) / (1000 * 60 * 60));
  let urgencyScore = 0;
  if (remainingHours <= 1.5) urgencyScore = 35;
  else if (remainingHours <= 3) urgencyScore = 28;
  else if (remainingHours <= 6) urgencyScore = 20;
  else urgencyScore = 12;

  // 3. Quantity impact score (up to 25 pts)
  const servings = donation.quantity_servings || (donation.quantity_kg * 3);
  let quantityScore = 10;
  if (servings >= 100) quantityScore = 25;
  else if (servings >= 50) quantityScore = 20;
  else if (servings >= 25) quantityScore = 15;

  return Math.min(100, Math.round(proximityScore + urgencyScore + quantityScore));
}
