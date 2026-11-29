(function (global) {
  'use strict';
  const MTRApp = global.MTRApp = global.MTRApp || {};

  MTRApp.parseMtrDateTime = function (str) {
    if (!str || typeof str !== 'string' || str === '-') return null;
    const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
  };

  MTRApp.extractClockHHMM = function (str) {
    if (!str || typeof str !== 'string') return '';
    const m = str.match(/(\d{2}:\d{2})/);
    return m ? m[1] : '';
  };

  MTRApp.computeMinutes = function (train, currTimeStr) {
    if (train && train.ttnt !== undefined && train.ttnt !== null && train.ttnt !== '' && train.ttnt !== '-') {
      const parsed = parseInt(String(train.ttnt).trim(), 10);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        return parsed;
      }
    }
    const arrDt = MTRApp.parseMtrDateTime(train && train.time);
    const curDt = MTRApp.parseMtrDateTime(currTimeStr);
    if (arrDt && curDt) {
      return Math.max(0, Math.round((arrDt.getTime() - curDt.getTime()) / 60000));
    }
    return null;
  };

  MTRApp.parseScheduleResponse = function (lineCode, staCode, json) {
    if (!json || typeof json !== 'object') {
      return { ok: false, error: 'INVALID_JSON', lineCode: lineCode };
    }
    if (Number(json.status) === 0) {
      return {
        ok: true,
        specialAlert: true,
        lineCode: lineCode,
        message: json.message || '',
        url: json.url || '',
        currTime: json.curr_time || json.cur_time || ''
      };
    }
    const key = lineCode + '-' + staCode;
    const stationBlock = (json.data && json.data[key]) ? json.data[key] : {};
    const currTime = (stationBlock.curr_time && stationBlock.curr_time !== '-')
      ? stationBlock.curr_time
      : (json.curr_time && json.curr_time !== '-' ? json.curr_time : '');

    function normalizeDir(arr) {
      if (!Array.isArray(arr)) return [];
      return arr
        .filter(function (item) { return item && item.valid !== 'N' && item.dest; })
        .sort(function (a, b) { return (parseInt(a.seq, 10) || 99) - (parseInt(b.seq, 10) || 99); })
        .slice(0, 4)
        .map(function (item) {
          return {
            dest: String(item.dest).toUpperCase(),
            plat: item.plat ? String(item.plat) : '-',
            minutes: MTRApp.computeMinutes(item, currTime),
            clock: MTRApp.extractClockHHMM(item.time),
            route: item.route ? String(item.route).toUpperCase() : '',
            seq: parseInt(item.seq, 10) || 0
          };
        });
    }

    return {
      ok: true,
      specialAlert: false,
      lineCode: lineCode,
      isdelay: String(json.isdelay || json.Isdelay || 'N').toUpperCase() === 'Y',
      currTime: currTime,
      UP: normalizeDir(stationBlock.UP),
      DOWN: normalizeDir(stationBlock.DOWN)
    };
  };

  MTRApp.buildDemoSchedule = function (lineCode, staCode) {
    const ln = MTRApp.LINES[lineCode];
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    const formatDt = function (dt) {
      return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()) + ' ' +
        pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + ':' + pad(dt.getSeconds());
    };
    const makeTrains = function (dests, platNum, offsets) {
      return offsets.map(function (mins, idx) {
        const arr = new Date(now.getTime() + mins * 60000);
        return {
          ttnt: String(mins),
          valid: 'Y',
          plat: String(platNum),
          time: formatDt(arr),
          source: '-',
          dest: dests[idx % dests.length],
          seq: String(idx + 1)
        };
      });
    };

    const upTerminus = MTRApp.isTerminusForDirection(lineCode, staCode, 'UP');
    const downTerminus = MTRApp.isTerminusForDirection(lineCode, staCode, 'DOWN');
    const key = lineCode + '-' + staCode;

    const payload = {
      sys_time: formatDt(now),
      curr_time: formatDt(now),
      status: 1,
      message: 'successful',
      isdelay: 'N',
      data: {}
    };
    payload.data[key] = {
      curr_time: formatDt(now),
      sys_time: formatDt(now),
      UP: upTerminus ? [] : makeTrains(ln.upDest, 1, [0, 3, 6, 10]),
      DOWN: downTerminus ? [] : makeTrains(ln.downDest, 2, [2, 5, 8, 12])
    };
    return MTRApp.parseScheduleResponse(lineCode, staCode, payload);
  };

  MTRApp.fetchLineSchedule = async function (lineCode, staCode, lang) {
    const url = MTRApp.API_BASE + '?line=' + encodeURIComponent(lineCode) +
      '&sta=' + encodeURIComponent(staCode) +
      '&lang=' + encodeURIComponent(lang);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;
    try {
      const resp = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const json = await resp.json();
      return MTRApp.parseScheduleResponse(lineCode, staCode, json);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
})(window);
