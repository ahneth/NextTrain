(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.haversineKm = function (lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = function (deg) { return (deg * Math.PI) / 180; };
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  MTRApp.formatDistance = function (km, lang) {
    if (km < 1) {
      const meters = Math.max(10, Math.round(km * 1000 / 10) * 10);
      return lang === 'TC' ? meters + '米' : meters + 'm';
    }
    const fixed = km < 10 ? km.toFixed(1) : Math.round(km).toString();
    return fixed + 'km';
  };

  MTRApp.findNearestStations = function (lat, lng, limit) {
    const list = Object.values(MTRApp.STATIONS).map(function (st) {
      return {
        code: st.code,
        distanceKm: MTRApp.haversineKm(lat, lng, st.lat, st.lng)
      };
    });
    list.sort(function (a, b) { return a.distanceKm - b.distanceKm; });
    return typeof limit === 'number' ? list.slice(0, limit) : list;
  };

  // Two-stage GPS request: high accuracy first, automatic low-accuracy (Wi-Fi/cell) fallback on timeout/unavailable
  MTRApp.requestPosition = function (onSuccess, onError) {
    if (!navigator.geolocation) {
      onError({ code: 0, message: 'Geolocation unsupported' });
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        function (err) {
          if (err && (err.code === 2 || err.code === 3)) {
            try {
              navigator.geolocation.getCurrentPosition(
                onSuccess,
                onError,
                { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
              );
            } catch (e2) {
              onError(e2);
            }
          } else {
            onError(err);
          }
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
      );
    } catch (e) {
      onError(e);
    }
  };
})(window);
