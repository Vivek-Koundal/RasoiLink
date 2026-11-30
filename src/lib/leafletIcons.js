import L from 'leaflet';

/**
 * Creates custom SVG icons for Leaflet without needing external PNG assets
 */
export const createCustomIcon = ({ bgClass, iconSvg, size = 36, pulse = false }) => {
  const html = `
    <div class="relative flex items-center justify-center">
      ${pulse ? '<span class="absolute w-10 h-10 rounded-full bg-blue-500/40 animate-ping"></span>' : ''}
      <div class="w-9 h-9 rounded-full ${bgClass} shadow-lg border-2 border-white flex items-center justify-center text-white transform hover:scale-110 transition-transform duration-200">
        ${iconSvg}
      </div>
      <div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-white"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size + 4],
    popupAnchor: [0, -size],
  });
};

// Acceptor Live GPS Blue Icon
export const acceptorGpsIcon = createCustomIcon({
  bgClass: 'bg-blue-600',
  pulse: true,
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M12 2v3m0 14v3m10-10h-3M5 12H2"></path>
    </svg>
  `
});

// Urgent Donor Icon (Shelf life < 2 Hours) -> Red
export const urgentDonorIcon = createCustomIcon({
  bgClass: 'bg-rose-600 ring-2 ring-rose-400/50',
  pulse: true,
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  `
});

// Normal Donor Icon (Shelf life >= 2 Hours) -> Green
export const normalDonorIcon = createCustomIcon({
  bgClass: 'bg-emerald-600',
  pulse: false,
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1"></path>
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path>
      <line x1="6" y1="1" x2="6" y2="4"></line>
      <line x1="10" y1="1" x2="10" y2="4"></line>
      <line x1="14" y1="1" x2="14" y2="4"></line>
    </svg>
  `
});

export const highlightedDonorIcon = createCustomIcon({
  bgClass: 'bg-indigo-700 ring-4 ring-amber-300',
  pulse: true,
  size: 44,
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1"></path>
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path>
      <line x1="6" y1="1" x2="6" y2="4"></line>
      <line x1="10" y1="1" x2="10" y2="4"></line>
      <line x1="14" y1="1" x2="14" y2="4"></line>
    </svg>
  `
});

// Donor Post Food Form Draggable Pin
export const draggableDonorPin = createCustomIcon({
  bgClass: 'bg-amber-600',
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
      <circle cx="12" cy="10" r="3"></circle>
    </svg>
  `
});

// Registered NGO Station Icon
export const ngoStationIcon = createCustomIcon({
  bgClass: 'bg-indigo-600',
  iconSvg: `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
    </svg>
  `
});
