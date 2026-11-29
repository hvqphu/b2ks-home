import { WeatherCondition, WeatherInfo } from '../types/b2ks';

const WEATHER_CACHE_KEY = 'b2ks_weather_cache_v1';
const WEATHER_COORDS_KEY = 'b2ks_weather_coords_v1';
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CoordsCache {
  lat: number;
  lon: number;
  label: string;
  isGeo?: boolean;
  ts: number;
}

function getDefaultCoordsByTimezone(): CoordsCache {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Tokyo') || tz.includes('Japan')) {
      return { lat: 35.6762, lon: 139.6503, label: 'Tokyo, Nhật Bản', ts: 0 };
    }
    if (tz.includes('Seoul')) {
      return { lat: 37.5665, lon: 126.978, label: 'Seoul, Hàn Quốc', ts: 0 };
    }
    if (tz.includes('Singapore')) {
      return { lat: 1.3521, lon: 103.8198, label: 'Singapore', ts: 0 };
    }
    if (tz.includes('Bangkok')) {
      return { lat: 13.7563, lon: 100.5018, label: 'Bangkok, Thái Lan', ts: 0 };
    }
    if (tz.includes('London')) {
      return { lat: 51.5072, lon: -0.1276, label: 'London, Anh', ts: 0 };
    }
    if (tz.includes('America/Los_Angeles')) {
      return { lat: 37.7749, lon: -122.4194, label: 'California, Hoa Kỳ', ts: 0 };
    }
    if (tz.includes('America/New_York')) {
      return { lat: 40.7128, lon: -74.006, label: 'New York, Hoa Kỳ', ts: 0 };
    }
    if (tz.includes('Asia/Ho_Chi_Minh') || tz.includes('Asia/Saigon')) {
      return { lat: 10.8231, lon: 106.6297, label: 'TP. Hồ Chí Minh', ts: 0 };
    }
    if (tz.includes('Asia/Hanoi')) {
      return { lat: 21.0278, lon: 105.8342, label: 'Hà Nội', ts: 0 };
    }
  } catch {
    // ignore timezone detection error
  }
  return { lat: 10.8231, lon: 106.6297, label: 'TP. Hồ Chí Minh', ts: 0 };
}

async function resolveLocationName(lat: number, lon: number, fallbackLabel: string): Promise<string> {
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 3200) : null;
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=vi`;
    const res = await fetch(url, { cache: 'no-store', signal: controller?.signal });
    if (timer) clearTimeout(timer);
    if (!res.ok) return fallbackLabel;
    const geo = (await res.json()) as {
      locality?: string;
      city?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    const parts: string[] = [];
    const primary = String(geo.locality || geo.city || '').trim();
    const region = String(geo.principalSubdivision || '').trim();
    if (primary) parts.push(primary);
    if (region && region !== primary) parts.push(region);
    if (parts.length === 0 && geo.countryName) parts.push(String(geo.countryName).trim());
    return parts.length > 0 ? parts.slice(0, 2).join(', ') : fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

export function mapWmoCodeToWeather(
  code: number,
  isDay: boolean
): { condition: WeatherCondition; label: string; icon: string } {
  if (code === 0) {
    return {
      condition: 'clear',
      label: isDay ? 'Nắng đẹp' : 'Trời quang',
      icon: isDay ? '☀️' : '🌙',
    };
  }
  if (code === 1 || code === 2) {
    return {
      condition: 'cloudy',
      label: isDay ? 'Nắng nhẹ, ít mây' : 'Ít mây',
      icon: isDay ? '🌤️' : '☁️',
    };
  }
  if (code === 3) {
    return {
      condition: 'cloudy',
      label: 'Nhiều mây',
      icon: '☁️',
    };
  }
  if (code === 45 || code === 48) {
    return {
      condition: 'fog',
      label: 'Sương mù',
      icon: '🌫️',
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      condition: 'rain',
      label: code >= 63 || code >= 81 ? 'Mưa rào' : 'Mưa nhẹ',
      icon: '🌧️',
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      condition: 'snow',
      label: 'Tuyết rơi',
      icon: '❄️',
    };
  }
  if (code >= 95) {
    return {
      condition: 'thunder',
      label: 'Mưa dông',
      icon: '⛈️',
    };
  }
  return {
    condition: 'clear',
    label: isDay ? 'Nắng đẹp' : 'Trời quang',
    icon: isDay ? '☀️' : '🌙',
  };
}

export function getCachedWeatherInfo(): WeatherInfo {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeatherInfo;
      if (parsed && typeof parsed.tempC === 'number' && parsed.condition) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt cache
  }
  const h = new Date().getHours();
  const isDay = h >= 6 && h < 18;
  return {
    condition: 'clear',
    label: isDay ? 'Nắng đẹp' : 'Trời quang',
    icon: isDay ? '☀️' : '🌙',
    tempC: 29,
    feelsLikeC: 31,
    humidity: 72,
    windKmh: 8,
    locationLabel: getDefaultCoordsByTimezone().label,
    isDay,
    updatedAt: 0,
  };
}

async function getSavedOrGeoCoords(requestGeo: boolean): Promise<CoordsCache> {
  const defaultCoords = getDefaultCoordsByTimezone();
  if (requestGeo && typeof navigator !== 'undefined' && navigator.geolocation) {
    const geoCoords = await new Promise<CoordsCache | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            label: defaultCoords.label,
            isGeo: true,
            ts: Date.now(),
          });
        },
        () => resolve(null),
        { timeout: 4500, maximumAge: 600000 }
      );
    });
    if (geoCoords) {
      geoCoords.label = await resolveLocationName(geoCoords.lat, geoCoords.lon, defaultCoords.label);
      try {
        localStorage.setItem(WEATHER_COORDS_KEY, JSON.stringify(geoCoords));
      } catch {
        // ignore
      }
      return geoCoords;
    }
  }

  try {
    const raw = localStorage.getItem(WEATHER_COORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CoordsCache;
      if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
        if (!parsed.label || parsed.label === 'Vị trí của bạn' || parsed.label === 'TP.HCM') {
          const resolved = await resolveLocationName(parsed.lat, parsed.lon, defaultCoords.label);
          parsed.label = resolved;
          try {
            localStorage.setItem(WEATHER_COORDS_KEY, JSON.stringify(parsed));
          } catch {
            // ignore
          }
        }
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return defaultCoords;
}

export async function fetchLiveWeatherInfo(force = false, requestGeo = false): Promise<WeatherInfo> {
  const cached = getCachedWeatherInfo();
  if (!force && !requestGeo && cached.updatedAt > 0 && Date.now() - cached.updatedAt < CACHE_TTL_MS && cached.locationLabel !== 'Vị trí của bạn') {
    return cached;
  }

  const coords = await getSavedOrGeoCoords(requestGeo);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m&timezone=auto`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return cached;
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
        is_day?: number;
        wind_speed_10m?: number;
      };
    };
    const cur = data?.current;
    if (!cur) return cached;

    const isDay = cur.is_day === 1;
    const code = Number(cur.weather_code ?? 0);
    const mapped = mapWmoCodeToWeather(code, isDay);
    const tempC = Math.round(Number(cur.temperature_2m ?? 28));
    const feelsLikeC = Math.round(Number(cur.apparent_temperature ?? tempC));
    const humidity = Math.max(0, Math.min(100, Math.round(Number(cur.relative_humidity_2m ?? 72))));
    const nextWeather: WeatherInfo = {
      condition: mapped.condition,
      label: mapped.label,
      icon: mapped.icon,
      tempC,
      feelsLikeC,
      humidity,
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 6)),
      locationLabel: coords.label,
      isDay,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(nextWeather));
    } catch {
      // ignore
    }
    return nextWeather;
  } catch {
    return cached;
  }
}
