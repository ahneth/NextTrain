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

  // Fast-first GPS: network/Wi-Fi fix first (sub-second), fallback to high-accuracy GPS on timeout/unavailable,
  // and optional silent high-accuracy refinement if top 2 stations are within 300m of each other.
  MTRApp.requestPosition = function (onSuccess, onError, onRefine) {
    if (!navigator.geolocation) {
      onError({ code: 0, message: 'Geolocation unsupported' });
      return;
    }

    function handleFastSuccess(pos) {
      onSuccess(pos);
      if (typeof onRefine === 'function') {
        const top2 = MTRApp.findNearestStations(pos.coords.latitude, pos.coords.longitude, 2);
        if (top2.length === 2 && (top2[1].distanceKm - top2[0].distanceKm) <= 0.3) {
          try {
            navigator.geolocation.getCurrentPosition(
              function (refinedPos) { onRefine(refinedPos, top2[0].code); },
              function () { /* Ignore silent refinement failure */ },
              { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
            );
          } catch (e) { /* Ignore */ }
        }
      }
    }

    try {
      navigator.geolocation.getCurrentPosition(
        handleFastSuccess,
        function (err) {
          if (err && (err.code === 2 || err.code === 3)) {
            try {
              navigator.geolocation.getCurrentPosition(
                onSuccess,
                onError,
                { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
              );
            } catch (e2) {
              onError(e2);
            }
          } else {
            onError(err);
          }
        },
        { enableHighAccuracy: false, timeout: 3000, maximumAge: 180000 }
      );
    } catch (e) {
      onError(e);
    }
  };
})(window);
