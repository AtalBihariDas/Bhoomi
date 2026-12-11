import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { googleMapsApiKey } from '@/lib/config/public';

let configured = false;

export async function loadGoogleMaps() {
  if (!configured) {
    setOptions({ key: googleMapsApiKey, v: 'weekly' });
    configured = true;
  }

  const [maps] = await Promise.all([importLibrary('maps'), importLibrary('marker')]);
  return maps;
}
