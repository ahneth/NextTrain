(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.VERSION = 'v1.2.3';
  MTRApp.BUILD = '20261129_2232';
  MTRApp.API_BASE = 'https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php';
  MTRApp.REFRESH_SECONDS = 30;

  // Grounded MTR Lines (5 requested lines) from MTR Next Train API Spec v1.7 & Data Dictionary v1.7
  MTRApp.LINES = {
    KTL: {
      code: 'KTL',
      en: 'Kwun Tong Line',
      tc: '觀塘綫',
      color: '#00AB4E',
      upDest: ['TIK'],
      downDest: ['WHA'],
      stations: ['WHA', 'HOM', 'YMT', 'MOK', 'PRE', 'SKM', 'KOT', 'LOF', 'WTS', 'DIH', 'CHH', 'KOB', 'NTK', 'KWT', 'LAT', 'YAT', 'TIK']
    },
    TWL: {
      code: 'TWL',
      en: 'Tsuen Wan Line',
      tc: '荃灣綫',
      color: '#ED1D24',
      upDest: ['TSW'],
      downDest: ['CEN'],
      stations: ['CEN', 'ADM', 'TST', 'JOR', 'YMT', 'MOK', 'PRE', 'SSP', 'CSW', 'LCK', 'MEF', 'LAK', 'KWF', 'KWH', 'TWH', 'TSW']
    },
    ISL: {
      code: 'ISL',
      en: 'Island Line',
      tc: '港島綫',
      color: '#007DC5',
      upDest: ['CHW'],
      downDest: ['KET'],
      stations: ['KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH', 'FOH', 'NOP', 'QUB', 'TAK', 'SWH', 'SKW', 'HFC', 'CHW']
    },
    TKL: {
      code: 'TKL',
      en: 'Tseung Kwan O Line',
      tc: '將軍澳綫',
      color: '#7D499D',
      upDest: ['POA', 'LHP'],
      downDest: ['NOP', 'TIK'],
      stations: ['NOP', 'QUB', 'YAT', 'TIK', 'TKO', 'LHP', 'HAH', 'POA']
    },
    TCL: {
      code: 'TCL',
      en: 'Tung Chung Line',
      tc: '東涌綫',
      color: '#F7943E',
      upDest: ['TUC'],
      downDest: ['HOK'],
      stations: ['HOK', 'KOW', 'OLY', 'NAC', 'LAK', 'TSY', 'SUN', 'TUC']
    }
  };

  MTRApp.LINE_ORDER = ['KTL', 'TWL', 'ISL', 'TKL', 'TCL'];

  // 56 unique supported stations with verified codes, EN/TC names, and WGS84 coordinates
  MTRApp.STATIONS = {
    WHA: { code: 'WHA', en: 'Whampoa', tc: '黃埔', lat: 22.3050, lng: 114.1896 },
    HOM: { code: 'HOM', en: 'Ho Man Tin', tc: '何文田', lat: 22.3093, lng: 114.1829 },
    YMT: { code: 'YMT', en: 'Yau Ma Tei', tc: '油麻地', lat: 22.3129, lng: 114.1707 },
    MOK: { code: 'MOK', en: 'Mong Kok', tc: '旺角', lat: 22.3191, lng: 114.1694 },
    PRE: { code: 'PRE', en: 'Prince Edward', tc: '太子', lat: 22.3245, lng: 114.1683 },
    SKM: { code: 'SKM', en: 'Shek Kip Mei', tc: '石硤尾', lat: 22.3320, lng: 114.1687 },
    KOT: { code: 'KOT', en: 'Kowloon Tong', tc: '九龍塘', lat: 22.3370, lng: 114.1762 },
    LOF: { code: 'LOF', en: 'Lok Fu', tc: '樂富', lat: 22.3380, lng: 114.1871 },
    WTS: { code: 'WTS', en: 'Wong Tai Sin', tc: '黃大仙', lat: 22.3417, lng: 114.1939 },
    DIH: { code: 'DIH', en: 'Diamond Hill', tc: '鑽石山', lat: 22.3401, lng: 114.2016 },
    CHH: { code: 'CHH', en: 'Choi Hung', tc: '彩虹', lat: 22.3348, lng: 114.2089 },
    KOB: { code: 'KOB', en: 'Kowloon Bay', tc: '九龍灣', lat: 22.3236, lng: 114.2142 },
    NTK: { code: 'NTK', en: 'Ngau Tau Kok', tc: '牛頭角', lat: 22.3153, lng: 114.2192 },
    KWT: { code: 'KWT', en: 'Kwun Tong', tc: '觀塘', lat: 22.3121, lng: 114.2265 },
    LAT: { code: 'LAT', en: 'Lam Tin', tc: '藍田', lat: 22.3067, lng: 114.2331 },
    YAT: { code: 'YAT', en: 'Yau Tong', tc: '油塘', lat: 22.2978, lng: 114.2372 },
    TIK: { code: 'TIK', en: 'Tiu Keng Leng', tc: '調景嶺', lat: 22.3042, lng: 114.2525 },

    CEN: { code: 'CEN', en: 'Central', tc: '中環', lat: 22.2820, lng: 114.1575 },
    ADM: { code: 'ADM', en: 'Admiralty', tc: '金鐘', lat: 22.2789, lng: 114.1647 },
    TST: { code: 'TST', en: 'Tsim Sha Tsui', tc: '尖沙咀', lat: 22.2972, lng: 114.1722 },
    JOR: { code: 'JOR', en: 'Jordan', tc: '佐敦', lat: 22.3049, lng: 114.1718 },
    SSP: { code: 'SSP', en: 'Sham Shui Po', tc: '深水埗', lat: 22.3308, lng: 114.1622 },
    CSW: { code: 'CSW', en: 'Cheung Sha Wan', tc: '長沙灣', lat: 22.3353, lng: 114.1564 },
    LCK: { code: 'LCK', en: 'Lai Chi Kok', tc: '荔枝角', lat: 22.3372, lng: 114.1483 },
    MEF: { code: 'MEF', en: 'Mei Foo', tc: '美孚', lat: 22.3381, lng: 114.1375 },
    LAK: { code: 'LAK', en: 'Lai King', tc: '荔景', lat: 22.3483, lng: 114.1261 },
    KWF: { code: 'KWF', en: 'Kwai Fong', tc: '葵芳', lat: 22.3569, lng: 114.1278 },
    KWH: { code: 'KWH', en: 'Kwai Hing', tc: '葵興', lat: 22.3633, lng: 114.1311 },
    TWH: { code: 'TWH', en: 'Tai Wo Hau', tc: '大窩口', lat: 22.3708, lng: 114.1250 },
    TSW: { code: 'TSW', en: 'Tsuen Wan', tc: '荃灣', lat: 22.3736, lng: 114.1178 },

    KET: { code: 'KET', en: 'Kennedy Town', tc: '堅尼地城', lat: 22.2811, lng: 114.1286 },
    HKU: { code: 'HKU', en: 'HKU', tc: '香港大學', lat: 22.2842, lng: 114.1356 },
    SYP: { code: 'SYP', en: 'Sai Ying Pun', tc: '西營盤', lat: 22.2856, lng: 114.1427 },
    SHW: { code: 'SHW', en: 'Sheung Wan', tc: '上環', lat: 22.2861, lng: 114.1517 },
    WAC: { code: 'WAC', en: 'Wan Chai', tc: '灣仔', lat: 22.2773, lng: 114.1728 },
    CAB: { code: 'CAB', en: 'Causeway Bay', tc: '銅鑼灣', lat: 22.2802, lng: 114.1835 },
    TIH: { code: 'TIH', en: 'Tin Hau', tc: '天后', lat: 22.2828, lng: 114.1917 },
    FOH: { code: 'FOH', en: 'Fortress Hill', tc: '炮台山', lat: 22.2881, lng: 114.1936 },
    NOP: { code: 'NOP', en: 'North Point', tc: '北角', lat: 22.2908, lng: 114.2008 },
    QUB: { code: 'QUB', en: 'Quarry Bay', tc: '鰂魚涌', lat: 22.2878, lng: 114.2097 },
    TAK: { code: 'TAK', en: 'Tai Koo', tc: '太古', lat: 22.2846, lng: 114.2161 },
    SWH: { code: 'SWH', en: 'Sai Wan Ho', tc: '西灣河', lat: 22.2817, lng: 114.2225 },
    SKW: { code: 'SKW', en: 'Shau Kei Wan', tc: '筲箕灣', lat: 22.2789, lng: 114.2289 },
    HFC: { code: 'HFC', en: 'Heng Fa Chuen', tc: '杏花邨', lat: 22.2769, lng: 114.2398 },
    CHW: { code: 'CHW', en: 'Chai Wan', tc: '柴灣', lat: 22.2644, lng: 114.2367 },

    TKO: { code: 'TKO', en: 'Tseung Kwan O', tc: '將軍澳', lat: 22.3074, lng: 114.2600 },
    LHP: { code: 'LHP', en: 'LOHAS Park', tc: '康城', lat: 22.2958, lng: 114.2689 },
    HAH: { code: 'HAH', en: 'Hang Hau', tc: '坑口', lat: 22.3156, lng: 114.2644 },
    POA: { code: 'POA', en: 'Po Lam', tc: '寶琳', lat: 22.3225, lng: 114.2581 },

    HOK: { code: 'HOK', en: 'Hong Kong', tc: '香港', lat: 22.2850, lng: 114.1581 },
    KOW: { code: 'KOW', en: 'Kowloon', tc: '九龍', lat: 22.3049, lng: 114.1615 },
    OLY: { code: 'OLY', en: 'Olympic', tc: '奧運', lat: 22.3178, lng: 114.1602 },
    NAC: { code: 'NAC', en: 'Nam Cheong', tc: '南昌', lat: 22.3267, lng: 114.1533 },
    TSY: { code: 'TSY', en: 'Tsing Yi', tc: '青衣', lat: 22.3584, lng: 114.1070 },
    SUN: { code: 'SUN', en: 'Sunny Bay', tc: '欣澳', lat: 22.3318, lng: 114.0288 },
    TUC: { code: 'TUC', en: 'Tung Chung', tc: '東涌', lat: 22.2893, lng: 113.9416 }
  };

  MTRApp.TEST_GPS_SPOTS = [
    { id: 'mk', en: 'Sim GPS: Mong Kok', tc: '模擬定位：旺角', lat: 22.3193, lng: 114.1695 },
    { id: 'qb', en: 'Sim GPS: Quarry Bay', tc: '模擬定位：鰂魚涌', lat: 22.2880, lng: 114.2102 },
    { id: 'ty', en: 'Sim GPS: Tsing Yi', tc: '模擬定位：青衣', lat: 22.3580, lng: 114.1075 }
  ];

  // Hydrate station -> lines mapping
  Object.values(MTRApp.STATIONS).forEach(function (st) { st.lines = []; });
  MTRApp.LINE_ORDER.forEach(function (lineCode) {
    MTRApp.LINES[lineCode].stations.forEach(function (staCode) {
      if (MTRApp.STATIONS[staCode] && MTRApp.STATIONS[staCode].lines.indexOf(lineCode) === -1) {
        MTRApp.STATIONS[staCode].lines.push(lineCode);
      }
    });
  });

  MTRApp.getStationName = function (code, lang) {
    const st = MTRApp.STATIONS[code];
    return st ? (lang === 'TC' ? st.tc : st.en) : code;
  };

  MTRApp.getLineName = function (lineCode, lang) {
    const ln = MTRApp.LINES[lineCode];
    return ln ? (lang === 'TC' ? ln.tc : ln.en) : lineCode;
  };

  MTRApp.isTerminusForDirection = function (lineCode, staCode, dir) {
    const ln = MTRApp.LINES[lineCode];
    if (!ln) return false;
    if (dir === 'UP') return ln.upDest.indexOf(staCode) !== -1;
    return ln.downDest.indexOf(staCode) !== -1 && !(lineCode === 'TKL' && staCode === 'TIK');
  };
})(window);
