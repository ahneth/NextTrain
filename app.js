(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.state = {
    lang: MTRApp.storageGet('mtr_lang_v1', 'EN') === 'TC' ? 'TC' : 'EN',
    stationCode: (function () {
      const saved = MTRApp.storageGet('mtr_station_v1', 'CEN');
      return MTRApp.STATIONS[saved] ? saved : 'CEN';
    })(),
    selectionSource: 'manual',
    userCoords: null,
    nearbyStations: [],
    favorites: MTRApp.loadFavorites(),
    activeLineFilter: 'ALL',
    searchQuery: '',
    demoMode: false,
    loading: false,
    lastUpdated: null,
    countdown: MTRApp.REFRESH_SECONDS,
    schedules: {},
    notice: null,
    fetchSeq: 0
  };

  let countdownTimer = null;

  function formatNowHHMMSS() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  MTRApp.restartAutoRefresh = function () {
    if (countdownTimer !== null) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    MTRApp.state.countdown = MTRApp.REFRESH_SECONDS;
    MTRApp.renderStatusBar();
    countdownTimer = setInterval(function () {
      MTRApp.state.countdown -= 1;
      if (MTRApp.state.countdown <= 0) {
        MTRApp.state.countdown = MTRApp.REFRESH_SECONDS;
        MTRApp.fetchCurrentStationSchedules();
      } else {
        MTRApp.renderStatusBar();
      }
    }, 1000);
  };

  MTRApp.fetchCurrentStationSchedules = async function () {
    const state = MTRApp.state;
    const seq = ++state.fetchSeq;
    const st = MTRApp.STATIONS[state.stationCode];
    state.loading = true;
    MTRApp.renderStatusBar();
    if (Object.keys(state.schedules).length === 0) MTRApp.renderSchedules();

    if (state.demoMode) {
      const nextSchedules = {};
      st.lines.forEach(function (lc) { nextSchedules[lc] = MTRApp.buildDemoSchedule(lc, st.code); });
      state.schedules = nextSchedules;
      state.lastUpdated = formatNowHHMMSS();
      state.loading = false;
      state.countdown = MTRApp.REFRESH_SECONDS;
      MTRApp.renderNotice();
      MTRApp.renderStatusBar();
      MTRApp.renderSchedules();
      return;
    }

    const settled = await Promise.allSettled(
      st.lines.map(function (lc) { return MTRApp.fetchLineSchedule(lc, st.code, state.lang); })
    );

    if (seq !== state.fetchSeq) return;

    const nextSchedules = {};
    let successCount = 0;
    let serverTime = null;

    st.lines.forEach(function (lc, idx) {
      const outcome = settled[idx];
      if (outcome.status === 'fulfilled' && outcome.value && outcome.value.ok) {
        nextSchedules[lc] = outcome.value;
        successCount += 1;
        if (!serverTime && outcome.value.currTime) {
          const m = outcome.value.currTime.match(/(\d{2}:\d{2}:\d{2})/);
          if (m) serverTime = m[1];
        }
      } else {
        nextSchedules[lc] = { ok: false, error: 'NETWORK', lineCode: lc };
      }
    });

    state.schedules = nextSchedules;
    state.loading = false;
    state.countdown = MTRApp.REFRESH_SECONDS;

    if (successCount > 0) {
      state.lastUpdated = serverTime || formatNowHHMMSS();
      if (state.notice && state.notice.isApiError) state.notice = null;
    } else {
      state.notice = {
        type: 'error',
        isApiError: true,
        text: MTRApp.I18N[state.lang].apiError,
        showRetry: true,
        showDemo: true
      };
    }

    MTRApp.renderNotice();
    MTRApp.renderStatusBar();
    MTRApp.renderSchedules();
  };

  MTRApp.selectStation = function (code, source) {
    if (!MTRApp.STATIONS[code]) return;
    MTRApp.state.stationCode = code;
    MTRApp.state.selectionSource = source || 'manual';
    MTRApp.state.schedules = {};
    MTRApp.storageSet('mtr_station_v1', code);
    MTRApp.renderStationHero();
    MTRApp.fetchCurrentStationSchedules();
    MTRApp.restartAutoRefresh();
  };

  MTRApp.applyCoordinates = function (lat, lng, isSimulated) {
    const state = MTRApp.state;
    state.userCoords = { lat: lat, lng: lng };
    const nearest = MTRApp.findNearestStations(lat, lng, 3);
    state.nearbyStations = nearest;

    if (nearest.length > 0 && nearest[0].distanceKm > 50) {
      state.notice = {
        type: 'info',
        kind: 'gpsFar',
        distKm: nearest[0].distanceKm,
        text: MTRApp.I18N[state.lang].gpsFar(MTRApp.formatDistance(nearest[0].distanceKm, state.lang)),
        showSimGps: true
      };
      MTRApp.renderNotice();
      MTRApp.selectStation('CEN', 'manual');
      return;
    }

    state.notice = null;
    MTRApp.renderNotice();
    MTRApp.selectStation(nearest[0].code, isSimulated ? 'sim-gps' : 'gps');
  };

  function handleGpsFailure(err) {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    els.gpsLocateBtn.disabled = false;
    els.gpsLocateText.textContent = t.nearestBtn;

    const code = err && typeof err.code === 'number' ? err.code : 1;
    let kind = 'gpsDenied';
    let msg = t.gpsDenied;
    if (code === 0) { kind = 'gpsUnsupported'; msg = t.gpsUnsupported; }
    else if (code === 2) { kind = 'gpsUnavailable'; msg = t.gpsUnavailable; }
    else if (code === 3) { kind = 'gpsTimeout'; msg = t.gpsTimeout; }

    state.notice = { type: 'warn', kind: kind, text: msg, showSimGps: true };
    MTRApp.renderNotice();
    MTRApp.renderStationHero();
    if (Object.keys(state.schedules).length === 0) {
      MTRApp.fetchCurrentStationSchedules();
      MTRApp.restartAutoRefresh();
    }
  }

  MTRApp.locateNearestStation = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];

    els.gpsLocateBtn.disabled = true;
    els.gpsLocateText.textContent = t.locatingBtn;
    els.locationPill.className = 'gps-pill';
    els.locationPill.textContent = t.locatingPill;

    MTRApp.requestPosition(
      function (pos) {
        els.gpsLocateBtn.disabled = false;
        els.gpsLocateText.textContent = MTRApp.I18N[state.lang].nearestBtn;
        MTRApp.applyCoordinates(pos.coords.latitude, pos.coords.longitude, false);
      },
      handleGpsFailure,
      function (refinedPos, prevNearestCode) {
        if (MTRApp.state.selectionSource !== 'gps' || MTRApp.state.stationCode !== prevNearestCode) return;
        const refinedTop = MTRApp.findNearestStations(refinedPos.coords.latitude, refinedPos.coords.longitude, 1);
        if (refinedTop.length > 0 && refinedTop[0].code !== prevNearestCode) {
          MTRApp.applyCoordinates(refinedPos.coords.latitude, refinedPos.coords.longitude, false);
        }
      }
    );
  };

  MTRApp.setLanguage = function (lang) {
    if (lang !== 'EN' && lang !== 'TC') return;
    const state = MTRApp.state;
    state.lang = lang;
    MTRApp.storageSet('mtr_lang_v1', lang);
    if (state.notice) {
      const t = MTRApp.I18N[lang];
      if (state.notice.isApiError) state.notice.text = t.apiError;
      else if (state.notice.kind === 'gpsFar') state.notice.text = t.gpsFar(MTRApp.formatDistance(state.notice.distKm, lang));
      else if (state.notice.kind && t[state.notice.kind]) state.notice.text = t[state.notice.kind];
    }
    MTRApp.renderAll();
  };

  function toggleFavorite() {
    const state = MTRApp.state;
    const code = state.stationCode;
    const idx = state.favorites.indexOf(code);
    if (idx === -1) state.favorites.unshift(code);
    else state.favorites.splice(idx, 1);
    MTRApp.storageSet('mtr_favs_v1', JSON.stringify(state.favorites));
    MTRApp.renderStationHero();
  }

  function openPicker() {
    MTRApp.state.searchQuery = '';
    MTRApp.els.stationSearchInput.value = '';
    MTRApp.renderLineFilters();
    MTRApp.renderStationPickerList();
    MTRApp.els.pickerModal.classList.add('open');
    setTimeout(function () { MTRApp.els.stationSearchInput.focus(); }, 60);
  }

  function closePicker() {
    MTRApp.els.pickerModal.classList.remove('open');
  }

  MTRApp.bindEvents = function () {
    const els = MTRApp.els;
    const state = MTRApp.state;

    els.btnLangEN.addEventListener('click', function () { MTRApp.setLanguage('EN'); });
    els.btnLangTC.addEventListener('click', function () { MTRApp.setLanguage('TC'); });
    els.gpsLocateBtn.addEventListener('click', MTRApp.locateNearestStation);
    els.openPickerBtn.addEventListener('click', openPicker);
    els.stationNameBtn.addEventListener('click', openPicker);
    els.closePickerBtn.addEventListener('click', closePicker);
    els.favToggleBtn.addEventListener('click', toggleFavorite);

    els.noticeDismissBtn.addEventListener('click', function () {
      state.notice = null;
      MTRApp.renderNotice();
    });

    els.manualRefreshBtn.addEventListener('click', function () {
      MTRApp.fetchCurrentStationSchedules();
      MTRApp.restartAutoRefresh();
    });

    els.nearbyChips.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-station]');
      if (!btn) return;
      const code = btn.getAttribute('data-station');
      const isFirst = state.nearbyStations[0] && state.nearbyStations[0].code === code;
      MTRApp.selectStation(code, isFirst ? (state.selectionSource === 'sim-gps' ? 'sim-gps' : 'gps') : 'manual');
    });

    els.noticeActions.addEventListener('click', function (e) {
      const simBtn = e.target.closest('[data-sim-gps]');
      if (simBtn) {
        const spotId = simBtn.getAttribute('data-sim-gps');
        const spot = MTRApp.TEST_GPS_SPOTS.find(function (s) { return s.id === spotId; });
        if (spot) MTRApp.applyCoordinates(spot.lat, spot.lng, true);
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      if (action === 'retry') {
        state.notice = null;
        MTRApp.fetchCurrentStationSchedules();
        MTRApp.restartAutoRefresh();
      } else if (action === 'demo') {
        state.demoMode = true;
        state.notice = null;
        MTRApp.fetchCurrentStationSchedules();
        MTRApp.restartAutoRefresh();
      } else if (action === 'exit-demo') {
        state.demoMode = false;
        state.notice = null;
        state.schedules = {};
        MTRApp.fetchCurrentStationSchedules();
        MTRApp.restartAutoRefresh();
      }
    });

    els.pickerModal.addEventListener('click', function (e) {
      if (e.target === els.pickerModal) closePicker();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.pickerModal.classList.contains('open')) closePicker();
    });

    els.stationSearchInput.addEventListener('input', function (e) {
      state.searchQuery = e.target.value;
      MTRApp.renderStationPickerList();
    });

    els.searchClearBtn.addEventListener('click', function () {
      state.searchQuery = '';
      els.stationSearchInput.value = '';
      MTRApp.renderStationPickerList();
      els.stationSearchInput.focus();
    });

    els.lineFilterRow.addEventListener('click', function (e) {
      const pill = e.target.closest('[data-line-filter]');
      if (!pill) return;
      state.activeLineFilter = pill.getAttribute('data-line-filter');
      MTRApp.renderLineFilters();
      MTRApp.renderStationPickerList();
    });

    els.stationListScroll.addEventListener('click', function (e) {
      const opt = e.target.closest('[data-pick-station]');
      if (!opt) return;
      const code = opt.getAttribute('data-pick-station');
      closePicker();
      MTRApp.selectStation(code, 'manual');
    });
  };

  MTRApp.init = function () {
    MTRApp.cacheDom();
    MTRApp.bindEvents();
    MTRApp.renderAll();
    MTRApp.locateNearestStation();
  };

  // Expose legacy alias for testing
  global.__MTR_APP__ = MTRApp;

  MTRApp.init();
})(window);
