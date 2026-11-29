(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.I18N = {
    EN: {
      title: 'MTR Next Train',
      nearestBtn: 'GPS',
      locatingBtn: '...',
      selectBtn: 'Station',
      nearbyLabel: 'Nearby:',
      manualBadge: 'Manual',
      nearestBadge: function (dist) { return 'Nearest · ' + dist; },
      simGpsBadge: function (dist) { return 'GPS (Sim) · ' + dist; },
      distAway: function (dist) { return dist; },
      locatingPill: 'Locating...',
      refresh: 'Refresh',
      connecting: 'Fetching live schedule...',
      updatedAt: function (t) { return 'Live · ' + t; },
      demoUpdatedAt: function (t) { return 'Demo · ' + t; },
      statusOffline: 'Offline · Tap Demo or Retry',
      nextIn: function (s) { return s + 's'; },
      towards: function (dest) { return 'To ' + dest; },
      platform: function (p) { return 'Plat ' + p; },
      arriving: 'Now',
      minOne: '1 min',
      minMany: function (n) { return n + ' mins'; },
      delayed: 'Delayed',
      noTrains: 'No trains',
      terminusNote: 'Terminus',
      specialServiceLink: 'View MTR Service Alert',
      modalTitle: 'Select MTR Station',
      searchPlaceholder: 'Search station (EN / 中文 / code)...',
      allLines: 'All Lines',
      favoritesGroup: 'Favorites',
      noResults: 'No matching MTR stations found.',
      gpsDenied: 'Browser GPS is blocked or denied here (works over HTTPS on GitHub Pages). Pick a station or test GPS below:',
      gpsUnavailable: 'GPS position unavailable right now. Retry or test GPS below:',
      gpsTimeout: 'GPS timed out. Retry or test GPS below:',
      gpsFar: function (dist) { return 'Outside Hong Kong (' + dist + ' away). Showing Central — pick a station or test HK GPS below:'; },
      gpsUnsupported: 'Geolocation is not supported on this browser. Please select a station manually.',
      apiError: 'Unable to reach DATA.GOV.HK right now. Retry or preview with simulated data.',
      retry: 'Retry',
      tryDemo: 'Demo Preview',
      exitDemo: 'Go Live',
      demoBanner: 'Showing simulated MTR arrival times. Tap "Go Live" to fetch real-time DATA.GOV.HK data.',
      footerHtml: 'Open data: <a href="https://data.gov.hk/en-data/dataset/mtr-data2-nexttrain-data" target="_blank" rel="noopener noreferrer">DATA.GOV.HK</a> · Auto-updates every 30s · v1.2.1 (20261129_1529)'
    },
    TC: {
      title: '港鐵實時到站',
      nearestBtn: '定位',
      locatingBtn: '...',
      selectBtn: '車站',
      nearbyLabel: '附近：',
      manualBadge: '手動',
      nearestBadge: function (dist) { return '最近 · ' + dist; },
      simGpsBadge: function (dist) { return '模擬定位 · ' + dist; },
      distAway: function (dist) { return dist; },
      locatingPill: '定位中...',
      refresh: '更新',
      connecting: '讀取實時班次中...',
      updatedAt: function (t) { return '實時 · ' + t; },
      demoUpdatedAt: function (t) { return '模擬 · ' + t; },
      statusOffline: '未能連線 · 可預覽模擬數據',
      nextIn: function (s) { return s + '秒'; },
      towards: function (dest) { return '往 ' + dest; },
      platform: function (p) { return p + '號月台'; },
      arriving: '即將到達',
      minOne: '1 分鐘',
      minMany: function (n) { return n + ' 分鐘'; },
      delayed: '延誤',
      noTrains: '暫無班次',
      terminusNote: '終點站',
      specialServiceLink: '查看港鐵特別車務安排',
      modalTitle: '選擇港鐵車站',
      searchPlaceholder: '搜尋車站（中文 / English / 代碼）...',
      allLines: '全部路綫',
      favoritesGroup: '常用車站',
      noResults: '找不到符合的港鐵車站。',
      gpsDenied: '此瀏覽器環境已停用或拒絕 GPS 定位（上載至 GitHub Pages HTTPS 後手機即可正常定位）。你可手動選站或測試定位：',
      gpsUnavailable: '暫時未能取得 GPS 位置，請重試或按以下按鈕測試定位：',
      gpsTimeout: 'GPS 定位逾時，請重試或按以下按鈕測試定位：',
      gpsFar: function (dist) { return '你的位置在香港以外（距離 ' + dist + '），已顯示中環站。你可手動選站或測試香港定位：'; },
      gpsUnsupported: '此瀏覽器不支援 GPS 定位功能，請手動選擇車站。',
      apiError: '暫時未能連接 DATA.GOV.HK，請重試或啟用模擬預覽。',
      retry: '重試',
      tryDemo: '模擬預覽',
      exitDemo: '返回實時',
      demoBanner: '現正顯示模擬港鐵到站時間，點擊「返回實時」即可讀取 DATA.GOV.HK 即時數據。',
      footerHtml: '開放數據：<a href="https://data.gov.hk/tc-data/dataset/mtr-data2-nexttrain-data" target="_blank" rel="noopener noreferrer">香港政府資料一線通 (DATA.GOV.HK)</a> · 每 30 秒自動更新 · v1.2.1 (20261129_1529)'
    }
  };

  MTRApp.storageGet = function (key, fallback) {
    try {
      const val = global.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  };

  MTRApp.storageSet = function (key, value) {
    try {
      global.localStorage.setItem(key, value);
    } catch (e) {
      // Ignore storage quota or sandbox restriction
    }
  };

  MTRApp.loadFavorites = function () {
    try {
      const raw = MTRApp.storageGet('mtr_favs_v1', '[]');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(function (c) { return !!MTRApp.STATIONS[c]; }) : [];
    } catch (e) {
      return [];
    }
  };
})(window);
