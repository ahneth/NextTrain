(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.escapeHtml = function (str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  MTRApp.cacheDom = function () {
    MTRApp.els = {
      appTitle: document.getElementById('appTitle'),
      btnLangEN: document.getElementById('btnLangEN'),
      btnLangTC: document.getElementById('btnLangTC'),
      noticeBanner: document.getElementById('noticeBanner'),
      noticeText: document.getElementById('noticeText'),
      noticeActions: document.getElementById('noticeActions'),
      noticeDismissBtn: document.getElementById('noticeDismissBtn'),
      locationPill: document.getElementById('locationPill'),
      stationCodeBadge: document.getElementById('stationCodeBadge'),
      stationNameBtn: document.getElementById('stationNameBtn'),
      stationPrimaryName: document.getElementById('stationPrimaryName'),
      stationSecondaryName: document.getElementById('stationSecondaryName'),
      favToggleBtn: document.getElementById('favToggleBtn'),
      favStarIcon: document.getElementById('favStarIcon'),
      stationLinesRow: document.getElementById('stationLinesRow'),
      gpsLocateBtn: document.getElementById('gpsLocateBtn'),
      gpsLocateText: document.getElementById('gpsLocateText'),
      openPickerBtn: document.getElementById('openPickerBtn'),
      openPickerText: document.getElementById('openPickerText'),
      nearbyStrip: document.getElementById('nearbyStrip'),
      nearbyLabel: document.getElementById('nearbyLabel'),
      nearbyChips: document.getElementById('nearbyChips'),
      statusDot: document.getElementById('statusDot'),
      statusText: document.getElementById('statusText'),
      countdownText: document.getElementById('countdownText'),
      manualRefreshBtn: document.getElementById('manualRefreshBtn'),
      refreshBtnText: document.getElementById('refreshBtnText'),
      refreshProgressFill: document.getElementById('refreshProgressFill'),
      schedulesWrap: document.getElementById('schedulesWrap'),
      appFooter: document.getElementById('appFooter'),
      pickerModal: document.getElementById('pickerModal'),
      modalTitle: document.getElementById('modalTitle'),
      closePickerBtn: document.getElementById('closePickerBtn'),
      stationSearchInput: document.getElementById('stationSearchInput'),
      searchClearBtn: document.getElementById('searchClearBtn'),
      lineFilterRow: document.getElementById('lineFilterRow'),
      stationListScroll: document.getElementById('stationListScroll')
    };
  };

  function formatEtaText(mins, t) {
    if (mins === null || mins === undefined) return '—';
    if (mins <= 0) return t.arriving;
    if (mins === 1) return t.minOne;
    return t.minMany(mins);
  }

  MTRApp.renderNotice = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;

    if (state.demoMode && !state.notice) {
      els.noticeBanner.className = 'notice-banner visible info';
      els.noticeText.textContent = t.demoBanner;
      els.noticeActions.innerHTML = '<button type="button" class="notice-btn" data-action="exit-demo">' + esc(t.exitDemo) + '</button>';
      return;
    }
    if (!state.notice) {
      els.noticeBanner.className = 'notice-banner';
      els.noticeText.textContent = '';
      els.noticeActions.innerHTML = '';
      return;
    }
    els.noticeBanner.className = 'notice-banner visible ' + state.notice.type;
    els.noticeText.textContent = state.notice.text;
    let actionsHtml = '';
    if (state.notice.showRetry) {
      actionsHtml += '<button type="button" class="notice-btn" data-action="retry">' + esc(t.retry) + '</button>';
    }
    if (state.notice.showDemo) {
      actionsHtml += '<button type="button" class="notice-btn" data-action="demo">' + esc(t.tryDemo) + '</button>';
    }
    if (state.notice.showSimGps) {
      MTRApp.TEST_GPS_SPOTS.forEach(function (spot) {
        const label = state.lang === 'TC' ? spot.tc : spot.en;
        actionsHtml += '<button type="button" class="notice-btn" data-sim-gps="' + spot.id + '">' + esc(label) + '</button>';
      });
    }
    els.noticeActions.innerHTML = actionsHtml;
  };

  MTRApp.renderHeaderAndLabels = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    document.documentElement.lang = state.lang === 'TC' ? 'zh-Hant-HK' : 'en';
    els.appTitle.textContent = t.title;
    els.btnLangEN.classList.toggle('active', state.lang === 'EN');
    els.btnLangTC.classList.toggle('active', state.lang === 'TC');
    els.gpsLocateText.textContent = t.nearestBtn;
    els.openPickerText.textContent = t.selectBtn;
    els.nearbyLabel.textContent = t.nearbyLabel;
    els.refreshBtnText.textContent = t.refresh;
    els.modalTitle.textContent = t.modalTitle;
    els.stationSearchInput.placeholder = t.searchPlaceholder;
    els.appFooter.innerHTML = t.footerHtml;
  };

  MTRApp.renderStationHero = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;
    const st = MTRApp.STATIONS[state.stationCode];

    els.stationCodeBadge.textContent = st.code;
    els.stationPrimaryName.textContent = state.lang === 'TC' ? st.tc : st.en;
    els.stationSecondaryName.textContent = state.lang === 'TC' ? st.en : st.tc;

    const isFav = state.favorites.indexOf(st.code) !== -1;
    els.favToggleBtn.classList.toggle('active', isFav);
    els.favStarIcon.setAttribute('fill', isFav ? 'currentColor' : 'none');

    let distText = null;
    if (state.userCoords) {
      const dKm = MTRApp.haversineKm(state.userCoords.lat, state.userCoords.lng, st.lat, st.lng);
      distText = MTRApp.formatDistance(dKm, state.lang);
    }

    if (state.selectionSource === 'gps' && distText) {
      els.locationPill.className = 'gps-pill';
      els.locationPill.textContent = t.nearestBadge(distText);
    } else if (state.selectionSource === 'sim-gps' && distText) {
      els.locationPill.className = 'gps-pill';
      els.locationPill.textContent = t.simGpsBadge(distText);
    } else if (distText) {
      els.locationPill.className = 'gps-pill manual';
      els.locationPill.textContent = t.manualBadge + ' · ' + t.distAway(distText);
    } else {
      els.locationPill.className = 'gps-pill manual';
      els.locationPill.textContent = t.manualBadge;
    }

    els.stationLinesRow.innerHTML = st.lines.map(function (lineCode) {
      const ln = MTRApp.LINES[lineCode];
      return '<span class="line-pill" style="background:' + ln.color + '">' +
        esc(MTRApp.getLineName(lineCode, state.lang)) +
        '</span>';
    }).join('');

    if (state.nearbyStations.length > 0) {
      els.nearbyStrip.classList.add('visible');
      els.nearbyChips.innerHTML = state.nearbyStations.map(function (item) {
        const active = item.code === state.stationCode ? ' active' : '';
        return '<button type="button" class="nearby-chip' + active + '" data-station="' + item.code + '">' +
          '<span>' + esc(MTRApp.getStationName(item.code, state.lang)) + '</span>' +
          '<span class="nearby-dist">' + esc(MTRApp.formatDistance(item.distanceKm, state.lang)) + '</span>' +
          '</button>';
      }).join('');
    } else {
      els.nearbyStrip.classList.remove('visible');
      els.nearbyChips.innerHTML = '';
    }
  };

  MTRApp.renderStatusBar = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    els.countdownText.textContent = t.nextIn(state.countdown);
    const pct = Math.max(0, Math.min(100, (state.countdown / MTRApp.REFRESH_SECONDS) * 100));
    els.refreshProgressFill.style.width = pct + '%';

    if (state.loading) {
      els.statusDot.className = 'status-dot loading';
      els.statusText.textContent = t.connecting;
      return;
    }

    const st = MTRApp.STATIONS[state.stationCode];
    const results = st.lines.map(function (lc) { return state.schedules[lc]; }).filter(Boolean);
    const anyError = results.length > 0 && results.every(function (r) { return !r.ok; });
    const anyDelay = results.some(function (r) { return r.ok && (r.isdelay || r.specialAlert); });

    if (state.demoMode) {
      els.statusDot.className = 'status-dot demo';
      els.statusText.textContent = t.demoUpdatedAt(state.lastUpdated || '--:--:--');
    } else if (anyError) {
      els.statusDot.className = 'status-dot error';
      els.statusText.textContent = t.statusOffline;
    } else if (anyDelay) {
      els.statusDot.className = 'status-dot warn';
      els.statusText.textContent = t.updatedAt(state.lastUpdated || '--:--:--');
    } else {
      els.statusDot.className = 'status-dot';
      els.statusText.textContent = t.updatedAt(state.lastUpdated || '--:--:--');
    }
  };

  function renderDirectionBlock(lineCode, staCode, dir, trains) {
    const state = MTRApp.state;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;
    const ln = MTRApp.LINES[lineCode];
    const uniqueDests = [];
    trains.forEach(function (tr) {
      if (uniqueDests.indexOf(tr.dest) === -1) uniqueDests.push(tr.dest);
    });
    const fallbackDests = dir === 'UP' ? ln.upDest : ln.downDest;
    const headerDests = uniqueDests.length > 0 ? uniqueDests : fallbackDests;
    const destLabel = headerDests.map(function (c) { return MTRApp.getStationName(c, state.lang); }).join(' / ');
    const arrow = dir === 'UP' ? '↗' : '↙';

    let bodyHtml = '';
    if (trains.length === 0) {
      const isTerm = MTRApp.isTerminusForDirection(lineCode, staCode, dir);
      bodyHtml = '<div class="empty-dir">' + esc(isTerm ? t.terminusNote : t.noTrains) + '</div>';
    } else {
      bodyHtml = '<div class="train-list">' + trains.map(function (tr, idx) {
        const arrivingCls = tr.minutes !== null && tr.minutes <= 0 ? ' arriving' : '';
        const firstCls = idx === 0 ? ' first-train' : '';
        return '<div class="train-row' + firstCls + '">' +
          '<div class="train-left">' +
            '<div class="plat-badge" style="background:' + ln.color + '" aria-label="' + esc(t.platform(tr.plat)) + '">' + esc(tr.plat) + '</div>' +
            '<div class="train-info">' +
              '<div class="train-dest">' + esc(MTRApp.getStationName(tr.dest, state.lang)) + '</div>' +
              '<div class="train-plat-sub">' + esc(t.platform(tr.plat)) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="train-right">' +
            '<div class="eta-value' + arrivingCls + '">' + esc(formatEtaText(tr.minutes, t)) + '</div>' +
            (tr.clock ? '<div class="eta-clock">' + esc(tr.clock) + '</div>' : '') +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    }

    return '<div class="direction-section">' +
      '<div class="direction-header">' +
        '<div class="direction-label"><span class="dir-arrow" style="color:' + ln.color + '">' + arrow + '</span> ' + esc(t.towards(destLabel)) + '</div>' +
      '</div>' +
      bodyHtml +
    '</div>';
  }

  MTRApp.renderSchedules = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;
    const st = MTRApp.STATIONS[state.stationCode];

    if (state.loading && Object.keys(state.schedules).length === 0) {
      els.schedulesWrap.innerHTML = st.lines.map(function () {
        return '<div class="skeleton-card">' +
          '<div class="skel-line" style="width:40%;height:14px"></div>' +
          '<div class="skel-line" style="width:100%;height:32px"></div>' +
          '<div class="skel-line" style="width:100%;height:32px;margin-bottom:0"></div>' +
        '</div>';
      }).join('');
      return;
    }

    els.schedulesWrap.innerHTML = st.lines.map(function (lineCode) {
      const ln = MTRApp.LINES[lineCode];
      const res = state.schedules[lineCode];
      let delayHtml = '';
      let contentHtml = '';

      if (!res) {
        contentHtml = '<div class="empty-dir" style="margin:8px">' + esc(t.connecting) + '</div>';
      } else if (!res.ok) {
        contentHtml = '<div class="empty-dir" style="margin:8px">' + esc(t.apiError) + '</div>';
      } else if (res.specialAlert) {
        contentHtml = '<div class="alert-box">' +
          '<div>' + esc(res.message || t.delayed) + '</div>' +
          (res.url ? '<a href="' + esc(res.url) + '" target="_blank" rel="noopener noreferrer">' + esc(t.specialServiceLink) + ' &rarr;</a>' : '') +
        '</div>';
      } else {
        if (res.isdelay) {
          delayHtml = '<span class="delay-badge">' + esc(t.delayed) + '</span>';
        }
        const dirs = ['UP', 'DOWN'];
        if (res.UP.length === 0 && res.DOWN.length > 0) dirs.reverse();
        contentHtml = '<div class="directions-grid">' +
          dirs.map(function (dir) { return renderDirectionBlock(lineCode, st.code, dir, res[dir]); }).join('') +
        '</div>';
      }

      return '<article class="line-card" data-line="' + lineCode + '">' +
        '<div class="line-card-header" style="background:' + ln.color + '">' +
          '<div class="line-card-title">' +
            '<span class="line-code-chip">' + lineCode + '</span>' +
            '<span>' + esc(MTRApp.getLineName(lineCode, state.lang)) + '</span>' +
          '</div>' +
          delayHtml +
        '</div>' +
        contentHtml +
      '</article>';
    }).join('');
  };

  MTRApp.renderLineFilters = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;
    const pills = [{ code: 'ALL', label: t.allLines, color: null }].concat(
      MTRApp.LINE_ORDER.map(function (lc) {
        return { code: lc, label: MTRApp.getLineName(lc, state.lang), color: MTRApp.LINES[lc].color };
      })
    );
    els.lineFilterRow.innerHTML = pills.map(function (p) {
      const active = state.activeLineFilter === p.code ? ' active' : '';
      const dot = p.color ? '<span class="line-dot" style="background:' + p.color + '"></span>' : '';
      return '<button type="button" class="filter-pill' + active + '" data-line-filter="' + p.code + '">' +
        dot + '<span>' + esc(p.label) + '</span>' +
      '</button>';
    }).join('');
  };

  MTRApp.renderStationPickerList = function () {
    const state = MTRApp.state;
    const els = MTRApp.els;
    const t = MTRApp.I18N[state.lang];
    const esc = MTRApp.escapeHtml;
    const q = state.searchQuery.trim().toLowerCase();
    els.searchClearBtn.classList.toggle('visible', q.length > 0);

    function stationMatches(st) {
      if (!q) return true;
      return st.en.toLowerCase().indexOf(q) !== -1 ||
        st.tc.indexOf(q) !== -1 ||
        st.code.toLowerCase().indexOf(q) !== -1;
    }

    function renderOption(st) {
      const selected = st.code === state.stationCode ? ' selected' : '';
      const dots = st.lines.map(function (lc) {
        return '<span class="line-dot" style="background:' + MTRApp.LINES[lc].color + '"></span>';
      }).join('');
      let distHtml = '';
      if (state.userCoords) {
        const dKm = MTRApp.haversineKm(state.userCoords.lat, state.userCoords.lng, st.lat, st.lng);
        distHtml = '<span>' + esc(MTRApp.formatDistance(dKm, state.lang)) + '</span>';
      }
      const primary = state.lang === 'TC' ? st.tc : st.en;
      const secondary = state.lang === 'TC' ? st.en : st.tc;
      return '<button type="button" class="station-option' + selected + '" data-pick-station="' + st.code + '">' +
        '<div class="option-left">' +
          '<div class="option-dots">' + dots + '</div>' +
          '<div class="option-names">' +
            '<span class="option-primary">' + esc(primary) + '</span>' +
            '<span class="option-secondary">' + esc(secondary) + ' · ' + st.code + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="option-right">' + distHtml + '</div>' +
      '</button>';
    }

    let html = '';
    if (!q && state.activeLineFilter === 'ALL' && state.favorites.length > 0) {
      html += '<div class="group-heading">&#9733; ' + esc(t.favoritesGroup) + '</div>';
      state.favorites.forEach(function (code) {
        if (MTRApp.STATIONS[code]) html += renderOption(MTRApp.STATIONS[code]);
      });
    }

    const linesToShow = state.activeLineFilter === 'ALL' ? MTRApp.LINE_ORDER : [state.activeLineFilter];

    if (q) {
      const seen = {};
      const matches = [];
      linesToShow.forEach(function (lc) {
        MTRApp.LINES[lc].stations.forEach(function (code) {
          if (!seen[code] && stationMatches(MTRApp.STATIONS[code])) {
            seen[code] = true;
            matches.push(MTRApp.STATIONS[code]);
          }
        });
      });
      html = matches.length === 0
        ? '<div class="no-results">' + esc(t.noResults) + '</div>'
        : matches.map(renderOption).join('');
    } else {
      linesToShow.forEach(function (lc) {
        const ln = MTRApp.LINES[lc];
        html += '<div class="group-heading"><span class="line-dot" style="background:' + ln.color + '"></span>' +
          esc(MTRApp.getLineName(lc, state.lang)) + '</div>';
        ln.stations.forEach(function (code) { html += renderOption(MTRApp.STATIONS[code]); });
      });
    }

    els.stationListScroll.innerHTML = html;
  };

  MTRApp.renderAll = function () {
    MTRApp.renderHeaderAndLabels();
    MTRApp.renderNotice();
    MTRApp.renderStationHero();
    MTRApp.renderStatusBar();
    MTRApp.renderSchedules();
    MTRApp.renderLineFilters();
    if (MTRApp.els.pickerModal.classList.contains('open')) {
      MTRApp.renderStationPickerList();
    }
  };
})(window);
