/**
 * Lịch Việt — Interactive UI/UX Prototype Application (Task U12)
 * Pre-G02 Design Prototype ONLY — NOT production code.
 * Supports UX-F01 .. UX-F08 across SCR-00 .. SCR-07 with full accessibility & state simulation.
 */
(function () {
  'use strict';

  var D = window.LichVietProtoData;

  var state = {
    vnToday: { year: 2026, month: 12, day: 18 },
    homeCompactMonth: { year: 2026, month: 12 },
    fr07Mode: 'unavailable', // 'unavailable' | 'partial' | 'verified'
    include2026Overrides: true,
    protoBarCollapsed: false,
    drawerOpen: false,
    drawerReturnFocusEl: null,
    picker: {
      open: false,
      mode: 'day', // 'day' | 'month' | 'year'
      targetBase: 'day', // 'day' | 'month' | 'year' | 'holidays'
      year: 2026,
      month: 12,
      day: 18,
      error: null,
      returnFocusEl: null
    },
    homeRolloverBanner: null, // null | 'updated' | 'failed'
    converter: {
      direction: 'solar-to-lunar',
      solar: { day: '21', month: '1', year: '1985' },
      lunar: { day: '1', month: '11', year: '2033', isLeapMonth: true },
      fieldErrors: {},
      formError: null,
      isSubmitting: false,
      result: null,
      copyState: null // null | 'success' | 'fallback'
    },
    dayCopyState: null, // null | 'success' | 'fallback'
    dismissedBanner: false
  };

  /* ------------------------------------------------------------------
   * Utilities: Escaping, Icons (Lucide-style inline SVG), Routing
   * ------------------------------------------------------------------ */
  function esc(val) {
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function brandSvg(size) {
    return (
      '<svg class="lv-brand__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="' +
      size +
      '" height="' +
      size +
      '" fill="none" aria-hidden="true" focusable="false">' +
      '<rect x="9" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />' +
      '<rect x="20" y="2.5" width="3" height="5" rx="1.5" fill="#A52B33" />' +
      '<rect x="4" y="5.5" width="24" height="23" rx="4.5" fill="#A52B33" />' +
      '<path d="M4 10C4 7.51472 6.01472 5.5 8.5 5.5H23.5C25.9853 5.5 28 7.51472 28 10V11.5H4V10Z" fill="#84232A" />' +
      '<path d="M18.2 14.5C15.1072 14.5 12.6 17.0072 12.6 20.1C12.6 23.1928 15.1072 25.7 18.2 25.7C19.62 25.7 20.916 25.171 21.903 24.299C20.986 24.621 19.991 24.797 18.953 24.797C15.86 24.797 13.353 22.29 13.353 19.197C13.353 17.326 14.271 15.669 15.68 14.649C16.469 14.551 17.323 14.5 18.2 14.5Z" fill="#FFFFFF" />' +
      '<circle cx="20.8" cy="18.2" r="1.2" fill="#FFFFFF" />' +
      '</svg>'
    );
  }

  function motifSvg() {
    return (
      '<svg class="lv-motif" viewBox="0 0 80 80" fill="none" aria-hidden="true" focusable="false">' +
      '<circle cx="58" cy="22" r="18" stroke="currentColor" stroke-width="1" />' +
      '<circle cx="58" cy="22" r="12" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" />' +
      '<path d="M18 22C30 14 44 30 58 22" stroke="currentColor" stroke-width="1" />' +
      '<path d="M36 44C46 38 56 50 68 44" stroke="currentColor" stroke-width="1" />' +
      '</svg>'
    );
  }

  function icon(name) {
    var icons = {
      chevronLeft: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
      chevronRight: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
      calendar: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
      calendarCheck: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="m9 14 2 2 4-4"/></svg>',
      flag: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
      sparkles: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>',
      moon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
      briefcase: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
      arrowRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
      copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
      menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
      close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      warn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    };
    return icons[name] || '';
  }

  function getRouteFromHash() {
    var raw = window.location.hash || '#/';
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    if (!raw || raw.charAt(0) !== '/') raw = '/';
    var qIdx = raw.indexOf('?');
    var hIdx = raw.indexOf('#');
    var anchor = null;
    var pathPart = raw;
    var queryPart = '';

    if (hIdx !== -1 && (qIdx === -1 || hIdx < qIdx)) {
      anchor = raw.slice(hIdx + 1);
      pathPart = raw.slice(0, hIdx);
    } else if (qIdx !== -1) {
      pathPart = raw.slice(0, qIdx);
      var afterQ = raw.slice(qIdx + 1);
      var h2 = afterQ.indexOf('#');
      if (h2 !== -1) {
        queryPart = afterQ.slice(0, h2);
        anchor = afterQ.slice(h2 + 1);
      } else {
        queryPart = afterQ;
      }
    }

    var params = {};
    if (queryPart) {
      queryPart.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        var k = eq === -1 ? pair : pair.slice(0, eq);
        var v = eq === -1 ? '' : pair.slice(eq + 1);
        try {
          params[decodeURIComponent(k)] = decodeURIComponent(v);
        } catch (e) {
          params[k] = v;
        }
      });
    }

    return {
      fullHash: '#' + raw,
      path: pathPart,
      params: params,
      anchor: anchor
    };
  }

  function navigateTo(hashPath, replace) {
    var target = hashPath.charAt(0) === '#' ? hashPath : '#' + hashPath;
    state.dismissedBanner = false;
    state.dayCopyState = null;
    if (replace) {
      window.history.replaceState(null, '', target);
      render();
    } else {
      if (window.location.hash === target) {
        render();
      } else {
        window.location.hash = target;
      }
    }
  }

  function resolveRoute(route) {
    var path = route.path;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;

    if (path === '/' || path === '') {
      return { screen: 'SCR-01', activeNav: 'today' };
    }

    if (path === '/lich-ngay') {
      return { screen: 'REDIRECT', to: '#/' };
    }

    if (path.indexOf('/lich-ngay/') === 0) {
      var slug = path.slice('/lich-ngay/'.length).replace(/\/$/, '');
      var parsed = D.parseIsoDateStrict(slug);
      if (!parsed.ok) {
        if (parsed.code === 'OUT_OF_SUPPORTED_RANGE') {
          return {
            screen: 'SCR-07-ERROR',
            activeNav: 'none',
            kind: 'out-of-range-404',
            title: 'Ngày nằm ngoài phạm vi hỗ trợ',
            message: parsed.message + ' Bạn có thể chọn ngày hợp lệ ngay bên dưới.'
          };
        }
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'invalid-date-404',
          title: 'Ngày hoặc đường dẫn không hợp lệ',
          message: parsed.message + ' Hệ thống không tự động đổi ngày sai sang ngày khác.'
        };
      }
      return { screen: 'SCR-02', activeNav: 'none', date: parsed.data };
    }

    if (path === '/lich-thang') {
      return {
        screen: 'REDIRECT',
        to: '#/lich-thang/' + state.vnToday.year + '/' + D.pad2(state.vnToday.month)
      };
    }

    if (path.indexOf('/lich-thang/') === 0) {
      var mParts = path.slice('/lich-thang/'.length).replace(/\/$/, '').split('/');
      if (mParts.length !== 2 || !/^\d{4}$/.test(mParts[0]) || !/^\d{1,2}$/.test(mParts[1])) {
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'not-found-404',
          title: 'Đường dẫn lịch tháng không hợp lệ',
          message: 'Đường dẫn chuẩn có dạng /lich-thang/YYYY/MM (ví dụ /lich-thang/2026/12).'
        };
      }
      var mYear = Number(mParts[0]);
      var mMonth = Number(mParts[1]);
      if (mMonth < 1 || mMonth > 12) {
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'invalid-date-404',
          title: 'Tháng dương lịch không tồn tại',
          message: 'Lịch dương chỉ có tháng 01 đến tháng 12 (không có tháng ' + mMonth + ').'
        };
      }
      if (mYear < minY || mYear > maxY) {
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'out-of-range-404',
          title: 'Tháng nằm ngoài phạm vi hỗ trợ',
          message: 'Phạm vi hiện tại hỗ trợ từ năm ' + minY + ' đến năm ' + maxY + '.'
        };
      }
      // Check ?day=DD
      var maxD = D.daysInSolarMonth(mYear, mMonth);
      var isCurrentVnMonth = mYear === state.vnToday.year && mMonth === state.vnToday.month;
      var defaultDay = isCurrentVnMonth ? state.vnToday.day : 1;
      var selectedDay = defaultDay;
      var invalidDayQuery = false;
      if (typeof route.params.day !== 'undefined' && route.params.day !== '') {
        if (/^\d{1,2}$/.test(route.params.day)) {
          var qDay = Number(route.params.day);
          if (qDay >= 1 && qDay <= maxD) {
            selectedDay = qDay;
          } else {
            invalidDayQuery = true;
          }
        } else {
          invalidDayQuery = true;
        }
      }
      return {
        screen: 'SCR-03',
        activeNav: 'month',
        year: mYear,
        month: mMonth,
        selectedDay: selectedDay,
        invalidDayQuery: invalidDayQuery
      };
    }

    if (path === '/lich-nam') {
      return { screen: 'REDIRECT', to: '#/lich-nam/' + state.vnToday.year };
    }

    if (path.indexOf('/lich-nam/') === 0) {
      var ySlug = path.slice('/lich-nam/'.length).replace(/\/$/, '');
      if (!/^\d{4}$/.test(ySlug)) {
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'not-found-404',
          title: 'Đường dẫn lịch năm không hợp lệ',
          message: 'Vui lòng nhập năm gồm đúng 4 chữ số (ví dụ /lich-nam/2026).'
        };
      }
      var yNum = Number(ySlug);
      if (yNum < minY || yNum > maxY) {
        return {
          screen: 'SCR-07-ERROR',
          activeNav: 'none',
          kind: 'out-of-range-404',
          title: 'Năm nằm ngoài phạm vi hỗ trợ',
          message: 'Phạm vi hiện tại hỗ trợ từ năm ' + minY + ' đến năm ' + maxY + '.'
        };
      }
      return { screen: 'SCR-04', activeNav: 'year', year: yNum };
    }

    if (path === '/doi-ngay-am-duong') {
      return { screen: 'SCR-05', activeNav: 'converter' };
    }

    if (path === '/ngay-le' || path.indexOf('/ngay-le/') === 0) {
      var holYear = state.vnToday.year;
      if (path.indexOf('/ngay-le/') === 0) {
        var hSlug = path.slice('/ngay-le/'.length).replace(/\/$/, '');
        if (!/^\d{4}$/.test(hSlug)) {
          return {
            screen: 'SCR-07-ERROR',
            activeNav: 'none',
            kind: 'not-found-404',
            title: 'Đường dẫn ngày lễ không hợp lệ',
            message: 'Đường dẫn hợp lệ có dạng /ngay-le hoặc /ngay-le/YYYY.'
          };
        }
        holYear = Number(hSlug);
        if (holYear < minY || holYear > maxY) {
          return {
            screen: 'SCR-07-ERROR',
            activeNav: 'none',
            kind: 'out-of-range-404',
            title: 'Năm tra cứu ngày lễ ngoài phạm vi hỗ trợ',
            message: 'Phạm vi hiện tại hỗ trợ từ năm ' + minY + ' đến năm ' + maxY + '.'
          };
        }
      }
      var validCats = ['all', 'public-holiday', 'commemoration', 'tradition'];
      var cat = route.params.category || 'all';
      var invalidQuery = false;
      if (validCats.indexOf(cat) === -1) {
        cat = 'all';
        invalidQuery = true;
      }
      var incM = route.params.includeMonthly === '1';
      if (typeof route.params.includeMonthly !== 'undefined' && route.params.includeMonthly !== '0' && route.params.includeMonthly !== '1') {
        incM = false;
        invalidQuery = true;
      }
      return {
        screen: 'SCR-06',
        activeNav: 'holidays',
        year: holYear,
        category: cat,
        includeMonthly: incM,
        invalidQuery: invalidQuery
      };
    }

    if (path === '/gioi-thieu') {
      return { screen: 'SCR-07-ABOUT', activeNav: 'none', anchor: route.anchor };
    }

    if (path === '/chinh-sach') {
      return { screen: 'SCR-07-POLICY', activeNav: 'none', anchor: route.anchor };
    }

    if (path === '/out-of-range') {
      return {
        screen: 'SCR-07-ERROR',
        activeNav: 'none',
        kind: 'out-of-range-404',
        title: 'Ngày nằm ngoài phạm vi hỗ trợ',
        message: 'Phạm vi hiện tại hỗ trợ từ năm ' + minY + ' đến năm ' + maxY + '.'
      };
    }

    if (path === '/500') {
      return {
        screen: 'SCR-07-ERROR',
        activeNav: 'none',
        kind: 'unexpected-500',
        title: 'Đã xảy ra sự cố hệ thống (500)',
        message: 'Chưa thể tải dữ liệu lịch. Vui lòng thử lại sau ít phút.',
        requestId: 'req_proto_500_demo'
      };
    }

    if (path === '/503') {
      return {
        screen: 'SCR-07-ERROR',
        activeNav: 'none',
        kind: 'service-unavailable-503',
        title: 'Dịch vụ dữ liệu tạm thời gián đoạn (503)',
        message: 'Chưa thể tải dữ liệu lịch. Hệ thống không hiển thị ngày âm giả khi mất kết nối nguồn.',
        requestId: 'req_proto_503_demo'
      };
    }

    return {
      screen: 'SCR-07-ERROR',
      activeNav: 'none',
      kind: 'not-found-404',
      title: 'Không tìm thấy trang (404)',
      message: 'Liên kết bạn truy cập không tồn tại hoặc đã thay đổi trên Lịch Việt.'
    };
  }

  /* ------------------------------------------------------------------
   * Shared Components
   * ------------------------------------------------------------------ */
  function renderPrototypeBar(route) {
    var collapsedClass = state.protoBarCollapsed ? ' lv-proto-bar--collapsed' : '';
    return (
      '<aside class="lv-proto-bar' +
      collapsedClass +
      '" aria-label="Thanh điều khiển Prototype Minh họa">' +
      '<div class="lv-proto-bar__inner">' +
      '<div class="lv-proto-bar__brand">' +
      '<span class="lv-proto-pill">Minh họa · UI Prototype U12</span>' +
      '<span class="lv-proto-bar__note">Tách biệt Pre-G02 · Không phải production</span>' +
      '</div>' +
      '<div class="lv-proto-controls">' +
      '<label for="proto-fr07-select" class="lv-sr-only">Chế độ FR-07</label>' +
      '<select id="proto-fr07-select" class="lv-proto-select" title="Mô phỏng trạng thái FR-07">' +
      '<option value="unavailable"' +
      (state.fr07Mode === 'unavailable' ? ' selected' : '') +
      '>FR-07: Unavailable (Mặc định)</option>' +
      '<option value="partial"' +
      (state.fr07Mode === 'partial' ? ' selected' : '') +
      '>FR-07: Partial (Can Chi OK, Giờ chờ)</option>' +
      '<option value="verified"' +
      (state.fr07Mode === 'verified' ? ' selected' : '') +
      '>FR-07: Verified (Minh họa 13 giờ H1)</option>' +
      '</select>' +
      '<button type="button" class="lv-proto-btn" id="proto-toggle-override">' +
      'Override 2026: ' +
      (state.include2026Overrides ? 'Có' : 'Chưa có') +
      '</button>' +
      '<select id="proto-jump-state" class="lv-proto-select" aria-label="Nhảy nhanh màn hình và ca lỗi">' +
      '<option value="">Nhảy nhanh trạng thái / lỗi…</option>' +
      '<option value="#/lich-ngay/1985-01-21">Fixture Tết 1985 (UTC+7)</option>' +
      '<option value="#/lich-ngay/2007-02-17">Fixture Tết 2007 (UTC+7)</option>' +
      '<option value="#/lich-ngay/2033-12-22">Fixture Tháng 11 nhuận 2033</option>' +
      '<option value="#/lich-ngay/1901-01-01">Biên dưới 1901-01-01 (Prev disabled)</option>' +
      '<option value="#/lich-ngay/2100-12-31">Biên trên 2100-12-31 (Next disabled)</option>' +
      '<option value="#/lich-thang/2026/12?day=31">SCR-03 Query ?day=31 (tháng 12)</option>' +
      '<option value="#/lich-thang/2026/04?day=31">SCR-03 Query ?day=31 lỗi (tháng 4)</option>' +
      '<option value="#/lich-nam/2024">SCR-04 Năm nhuận 2024 (29/02)</option>' +
      '<option value="#/lich-nam/1900">SCR-07 404 Ngoài phạm vi (1900)</option>' +
      '<option value="#/lich-ngay/2026-02-31">SCR-07 404 Ngày sai (31/02/2026)</option>' +
      '<option value="#/503">SCR-07 Lỗi dịch vụ (503)</option>' +
      '<option value="#/500">SCR-07 Lỗi hệ thống (500)</option>' +
      '</select>' +
      '<a class="lv-proto-btn" href="./preview.html" target="_blank" rel="noopener">Mở Preview Desktop + Mobile</a>' +
      '</div>' +
      '<button type="button" class="lv-proto-btn" id="proto-collapse-btn" aria-expanded="' +
      String(!state.protoBarCollapsed) +
      '">' +
      (state.protoBarCollapsed ? 'Mở thanh Prototype' : 'Thu gọn') +
      '</button>' +
      '</div>' +
      '</aside>'
    );
  }

  function renderHeader(activeNav) {
    var y = state.vnToday.year;
    var m = D.pad2(state.vnToday.month);
    var navItems = [
      { id: 'today', label: 'Hôm nay', href: '#/' },
      { id: 'month', label: 'Lịch tháng', href: '#/lich-thang/' + y + '/' + m },
      { id: 'year', label: 'Lịch năm', href: '#/lich-nam/' + y },
      { id: 'converter', label: 'Đổi ngày', href: '#/doi-ngay-am-duong' },
      { id: 'holidays', label: 'Ngày lễ', href: '#/ngay-le' }
    ];

    var desktopLinks = navItems
      .map(function (item) {
        var current = activeNav === item.id ? ' aria-current="page"' : '';
        return '<li><a class="lv-desktop-nav__link" href="' + item.href + '"' + current + '>' + item.label + '</a></li>';
      })
      .join('');

    return (
      '<header class="lv-header">' +
      '<div class="lv-header__inner">' +
      '<a class="lv-brand" href="#/" aria-label="Lịch Việt — Về trang chủ Hôm nay">' +
      brandSvg(32) +
      '<span>Lịch Việt</span>' +
      '</a>' +
      '<div class="lv-header__divider" aria-hidden="true"></div>' +
      '<nav class="lv-desktop-nav" aria-label="Điều hướng chính">' +
      '<ul class="lv-desktop-nav__list">' +
      desktopLinks +
      '</ul>' +
      '</nav>' +
      '<button type="button" class="lv-mobile-menu-btn" id="lv-mobile-menu-trigger" aria-expanded="' +
      String(state.drawerOpen) +
      '" aria-controls="lv-mobile-drawer" aria-label="Mở menu điều hướng">' +
      icon('menu') +
      '</button>' +
      '</div>' +
      '</header>'
    );
  }

  function renderDrawer(activeNav) {
    var y = state.vnToday.year;
    var m = D.pad2(state.vnToday.month);
    var mainItems = [
      { id: 'today', label: 'Hôm nay', href: '#/' },
      { id: 'month', label: 'Lịch tháng', href: '#/lich-thang/' + y + '/' + m },
      { id: 'year', label: 'Lịch năm', href: '#/lich-nam/' + y },
      { id: 'converter', label: 'Đổi ngày', href: '#/doi-ngay-am-duong' },
      { id: 'holidays', label: 'Ngày lễ', href: '#/ngay-le' }
    ];
    var infoItems = [
      { id: 'about', label: 'Giới thiệu', href: '#/gioi-thieu' },
      { id: 'policy', label: 'Chính sách', href: '#/chinh-sach' }
    ];

    function buildLinks(items) {
      return items
        .map(function (item) {
          var current = activeNav === item.id ? ' aria-current="page"' : '';
          return '<li><a class="lv-drawer__link" href="' + item.href + '"' + current + '>' + item.label + '</a></li>';
        })
        .join('');
    }

    return (
      '<div class="lv-drawer-backdrop" id="lv-drawer-backdrop"' +
      (state.drawerOpen ? '' : ' hidden') +
      '>' +
      '<div class="lv-drawer" id="lv-mobile-drawer" role="dialog" aria-modal="true" aria-labelledby="lv-drawer-title">' +
      '<div class="lv-drawer__header">' +
      '<span class="lv-brand">' +
      brandSvg(28) +
      '<span>Lịch Việt</span>' +
      '</span>' +
      '<h2 id="lv-drawer-title" class="lv-sr-only">Menu điều hướng</h2>' +
      '<button type="button" class="lv-drawer__close" id="lv-drawer-close" aria-label="Đóng menu điều hướng">' +
      icon('close') +
      '</button>' +
      '</div>' +
      '<nav aria-label="Menu di động">' +
      '<ul class="lv-drawer__list">' +
      buildLinks(mainItems) +
      '</ul>' +
      '<hr class="lv-drawer__sep" />' +
      '<ul class="lv-drawer__list">' +
      buildLinks(infoItems) +
      '</ul>' +
      '</nav>' +
      '</div>' +
      '</div>'
    );
  }

  function renderFooter() {
    var meta = D.PROTOTYPE_META;
    var rangeText = meta.verifiedSolarRange
      ? meta.verifiedSolarRange.minSolarYear + '–' + meta.verifiedSolarRange.maxSolarYear
      : meta.supportedSolarRange.minSolarYear + '–' + meta.supportedSolarRange.maxSolarYear + ' (đang kiểm chứng · Prototype Minh họa)';

    return (
      '<footer class="lv-footer">' +
      '<div class="lv-footer__inner">' +
      '<div class="lv-footer__top">' +
      '<a class="lv-brand" href="#/" aria-label="Lịch Việt — Về trang chủ">' +
      brandSvg(28) +
      '<span>Lịch Việt</span>' +
      '</a>' +
      '<nav class="lv-footer__nav" aria-label="Liên kết thông tin và chính sách">' +
      '<a class="lv-footer__link" href="#/gioi-thieu">Giới thiệu</a>' +
      '<a class="lv-footer__link" href="#/gioi-thieu#nguon-du-lieu">Phương pháp & nguồn</a>' +
      '<a class="lv-footer__link" href="#/chinh-sach">Chính sách</a>' +
      '<a class="lv-footer__link" href="#/gioi-thieu#lien-he">Báo lỗi dữ liệu</a>' +
      '</nav>' +
      '</div>' +
      '<div class="lv-footer__meta">' +
      '<span>Nội dung văn hóa dân gian (Can Chi, tiết khí, giờ tốt) chỉ mang tính tham khảo.</span>' +
      '<span class="lv-tabular">Phiên bản: ' +
      esc(meta.rulesVersion) +
      ' · Phạm vi: ' +
      esc(rangeText) +
      '</span>' +
      '</div>' +
      '</div>' +
      '</footer>'
    );
  }

  function renderBreadcrumb(items) {
    if (!items || !items.length) return '';
    var lis = items
      .map(function (item, idx) {
        var sep = idx > 0 ? '<span aria-hidden="true">›</span>' : '';
        var inner = item.href
          ? '<a class="lv-breadcrumb__link" href="' + item.href + '">' + esc(item.label) + '</a>'
          : '<span class="lv-breadcrumb__current" aria-current="page">' + esc(item.label) + '</span>';
        return '<li class="lv-breadcrumb__item">' + sep + inner + '</li>';
      })
      .join('');
    return '<nav class="lv-breadcrumb" aria-label="Breadcrumb"><ol class="lv-breadcrumb__list">' + lis + '</ol></nav>';
  }

  function renderHolidayBadge(h) {
    if (h.overrideType === 'annotate-swap') {
      return '<span class="lv-badge lv-badge--swap">' + icon('briefcase') + '<span>Ngày làm việc (Hoán đổi)</span></span>';
    }
    if (h.significance === 'monthly-observance') {
      return '<span class="lv-badge lv-badge--monthly">' + icon('moon') + '<span>Mùng 1 / Rằm</span></span>';
    }
    if (h.category === 'public-holiday') {
      if (h.isOfficialDayOff) {
        return '<span class="lv-badge lv-badge--holiday">' + icon('calendarCheck') + '<span>Ngày lễ · Nghỉ chính thức</span></span>';
      }
      return '<span class="lv-badge lv-badge--commemoration">' + icon('calendar') + '<span>Ngày lễ (Chưa nghỉ luật định)</span></span>';
    }
    if (h.category === 'commemoration') {
      return '<span class="lv-badge lv-badge--commemoration">' + icon('flag') + '<span>Kỷ niệm</span></span>';
    }
    return '<span class="lv-badge lv-badge--tradition">' + icon('sparkles') + '<span>Truyền thống</span></span>';
  }

  function renderDateNavigator(opts) {
    var prevEl = opts.prevHref
      ? '<a class="lv-btn lv-btn--soft' +
        (opts.compactArrows ? ' lv-btn--icon' : '') +
        '" href="' +
        opts.prevHref +
        '" aria-label="' +
        esc(opts.prevAria) +
        '">' +
        icon('chevronLeft') +
        (opts.compactArrows ? '' : '<span class="lv-date-nav__text-desktop">' + esc(opts.prevLabel) + '</span>') +
        '</a>'
      : '<button type="button" class="lv-btn lv-btn--soft' +
        (opts.compactArrows ? ' lv-btn--icon' : '') +
        '" disabled aria-disabled="true" aria-label="' +
        esc(opts.prevAria + ' (đã ở biên phạm vi)') +
        '">' +
        icon('chevronLeft') +
        (opts.compactArrows ? '' : '<span class="lv-date-nav__text-desktop">' + esc(opts.prevLabel) + '</span>') +
        '</button>';

    var nextEl = opts.nextHref
      ? '<a class="lv-btn lv-btn--soft' +
        (opts.compactArrows ? ' lv-btn--icon' : '') +
        '" href="' +
        opts.nextHref +
        '" aria-label="' +
        esc(opts.nextAria) +
        '">' +
        (opts.compactArrows ? '' : '<span class="lv-date-nav__text-desktop">' + esc(opts.nextLabel) + '</span>') +
        icon('chevronRight') +
        '</a>'
      : '<button type="button" class="lv-btn lv-btn--soft' +
        (opts.compactArrows ? ' lv-btn--icon' : '') +
        '" disabled aria-disabled="true" aria-label="' +
        esc(opts.nextAria + ' (đã ở biên phạm vi)') +
        '">' +
        (opts.compactArrows ? '' : '<span class="lv-date-nav__text-desktop">' + esc(opts.nextLabel) + '</span>') +
        icon('chevronRight') +
        '</button>';

    var todayEl = opts.hideTodayButton
      ? ''
      : '<a class="lv-btn lv-btn--secondary lv-date-nav__today-btn" href="' + opts.todayHref + '">' + esc(opts.todayLabel) + '</a>';

    return (
      '<div class="lv-date-nav">' +
      '<div class="lv-date-nav__row1">' +
      prevEl +
      '<button type="button" class="lv-btn lv-btn--soft lv-date-nav__picker-btn lv-tabular" id="lv-open-picker" ' +
      'data-picker-mode="' +
      esc(opts.mode) +
      '" data-picker-target="' +
      esc(opts.targetBase) +
      '" data-picker-year="' +
      opts.year +
      '" data-picker-month="' +
      (opts.month || 1) +
      '" data-picker-day="' +
      (opts.day || 1) +
      '" aria-haspopup="dialog" aria-expanded="' +
      String(state.picker.open) +
      '">' +
      icon('calendar') +
      '<span>' +
      esc(opts.currentLabel) +
      ' ▾</span>' +
      '</button>' +
      nextEl +
      '</div>' +
      todayEl +
      '</div>'
    );
  }

  function renderDatePickerDialog() {
    if (!state.picker.open) {
      return '<div class="lv-modal-backdrop" id="lv-picker-backdrop" hidden></div>';
    }
    var p = state.picker;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    var title = p.mode === 'year' ? 'Chọn năm' : p.mode === 'month' ? 'Chọn tháng và năm' : 'Chọn ngày dương lịch';
    var daysInM = D.daysInSolarMonth(Number(p.year) || 2026, Number(p.month) || 1);

    var dayInputHtml = '';
    if (p.mode === 'day') {
      var dayOpts = '';
      for (var d = 1; d <= 31; d++) {
        dayOpts += '<option value="' + d + '"' + (Number(p.day) === d ? ' selected' : '') + '>' + D.pad2(d) + '</option>';
      }
      dayInputHtml =
        '<div class="lv-field">' +
        '<label class="lv-field__label" for="lv-pick-day">Ngày (tối đa ' +
        daysInM +
        ')</label>' +
        '<select id="lv-pick-day" class="lv-select">' +
        dayOpts +
        '</select>' +
        '</div>';
    }

    var monthInputHtml = '';
    if (p.mode === 'day' || p.mode === 'month') {
      var monthOpts = '';
      for (var m = 1; m <= 12; m++) {
        monthOpts += '<option value="' + m + '"' + (Number(p.month) === m ? ' selected' : '') + '>Tháng ' + m + '</option>';
      }
      monthInputHtml =
        '<div class="lv-field">' +
        '<label class="lv-field__label" for="lv-pick-month">Tháng</label>' +
        '<select id="lv-pick-month" class="lv-select">' +
        monthOpts +
        '</select>' +
        '</div>';
    }

    var errHtml = p.error
      ? '<div class="lv-banner lv-banner--error" role="alert" style="margin-top:12px;margin-bottom:0">' +
        '<div class="lv-banner__content">' +
        icon('warn') +
        '<span>' +
        esc(p.error) +
        '</span></div></div>'
      : '';

    return (
      '<div class="lv-modal-backdrop" id="lv-picker-backdrop">' +
      '<div class="lv-modal" role="dialog" aria-modal="true" aria-labelledby="lv-picker-title">' +
      '<div class="lv-modal__header">' +
      '<h2 class="lv-h3" id="lv-picker-title" style="margin:0">' +
      title +
      '</h2>' +
      '<button type="button" class="lv-drawer__close" id="lv-picker-close" aria-label="Đóng hộp chọn ngày">' +
      icon('close') +
      '</button>' +
      '</div>' +
      '<form id="lv-picker-form" novalidate>' +
      '<div class="lv-form-grid-3">' +
      dayInputHtml +
      monthInputHtml +
      '<div class="lv-field">' +
      '<label class="lv-field__label" for="lv-pick-year">Năm (' +
      minY +
      '–' +
      maxY +
      ')</label>' +
      '<input id="lv-pick-year" class="lv-input lv-tabular" type="text" inputmode="numeric" value="' +
      esc(p.year) +
      '" />' +
      '</div>' +
      '</div>' +
      errHtml +
      '<div class="lv-btn-pair">' +
      '<button type="submit" class="lv-btn lv-btn--primary">Đi tới</button>' +
      '<button type="button" class="lv-btn lv-btn--soft" id="lv-picker-today">Về Hôm nay</button>' +
      '</div>' +
      '</form>' +
      '</div>' +
      '</div>'
    );
  }

  function getLunarDisplayForSolar(date) {
    var iso = D.formatIso(date);
    var fix = D.LUNAR_FIXTURES[iso];
    if (fix) {
      return {
        isKnown: true,
        isDemoPlaceholder: fix.isDemoPlaceholder,
        isLeapMonth: fix.lunar.isLeapMonth,
        text: fix.labelVi,
        sourceTag: fix.sourceTag
      };
    }
    return {
      isKnown: false,
      isDemoPlaceholder: true,
      isLeapMonth: false,
      text: 'Chưa nối Calendar Engine (Phase C) — Prototype chỉ nạp fixture minh họa',
      sourceTag: 'Ngoài tập fixture mẫu của Prototype U12'
    };
  }

  function renderSourceNote(variant) {
    var meta = D.PROTOTYPE_META;
    var text =
      variant === 'holiday'
        ? 'Phân tách ngày nghỉ chính thức (Điều 112 BLLĐ 2019 / Thông báo năm) với ngày kỷ niệm và truyền thống. Không suy đoán ngày nghỉ bù khi thiếu thông báo chính thức.'
        : 'Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo. Dữ liệu âm lịch trong Prototype U12 chỉ là mẫu minh họa/fixture trước khi nối Calendar Engine (Phase C).';
    return (
      '<aside class="lv-source-note" aria-label="Nguồn dữ liệu và quy ước">' +
      '<p style="margin:0 0 6px">' +
      esc(text) +
      '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center">' +
      '<span class="lv-tabular">Quy tắc: ' +
      esc(meta.rulesVersion) +
      ' · Múi giờ: Asia/Ho_Chi_Minh (UTC+7)</span>' +
      '<a href="#/gioi-thieu#nguon-du-lieu" style="display:inline-flex;align-items:center;gap:4px">Phương pháp & nguồn ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      '</aside>'
    );
  }

  function renderCulturalMiniBlocks() {
    if (state.fr07Mode === 'unavailable') {
      return (
        '<div class="lv-cult-unavailable" style="margin-top:16px">' +
        '<strong>Can Chi & Tiết khí (FR-07):</strong> Thông tin này đang được xác minh. ' +
        '<a href="#/gioi-thieu#van-hoa">Tìm hiểu quy chuẩn kiểm chứng</a>' +
        '</div>'
      );
    }
    return (
      '<div class="lv-cultural-mini">' +
      '<div class="lv-cult-box">' +
      '<div class="lv-cult-box__label">Can Chi (Minh họa · Hệ A)</div>' +
      '<div class="lv-cult-box__val">Mẫu minh họa UI — Chờ fixture C07</div>' +
      '</div>' +
      '<div class="lv-cult-box">' +
      '<div class="lv-cult-box__label">Tiết khí (Minh họa · UTC+7)</div>' +
      '<div class="lv-cult-box__val">Mẫu minh họa UI — Chờ fixture C08</div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------
   * SCR-01: Trang chủ Hôm nay (#/)
   * ------------------------------------------------------------------ */
  function renderHomeScreen() {
    var today = state.vnToday;
    var todayIso = D.formatIso(today);
    var dow = D.getWeekday(today.year, today.month, today.day);
    var weekdayText = D.WEEKDAY_NAMES_VI[dow];
    var prevRes = D.addSolarDays(today, -1);
    var nextRes = D.addSolarDays(today, 1);
    var lunarInfo = getLunarDisplayForSolar(today);
    var holidaysToday = D.getSampleHolidaysForYear(today.year, state.include2026Overrides).filter(function (h) {
      return D.compareSolarDates(h.solarDate, today) === 0;
    });

    // Compact month grid (local month state, independent of DayHero)
    var cm = state.homeCompactMonth;
    var gridData = D.buildMonthCells(cm.year, cm.month, today, state.include2026Overrides);
    var prevMonthY = cm.month === 1 ? cm.year - 1 : cm.year;
    var prevMonthM = cm.month === 1 ? 12 : cm.month - 1;
    var nextMonthY = cm.month === 12 ? cm.year + 1 : cm.year;
    var nextMonthM = cm.month === 12 ? 1 : cm.month + 1;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;

    var rolloverBannerHtml = '';
    if (state.homeRolloverBanner === 'updated') {
      rolloverBannerHtml =
        '<div class="lv-banner lv-banner--success" role="status">' +
        '<div class="lv-banner__content">' +
        icon('info') +
        '<span>Đã chuyển sang ngày mới theo đồng hồ Việt Nam (00:00:00 Asia/Ho_Chi_Minh).</span></div>' +
        '<div class="lv-banner__actions"><button type="button" class="lv-btn lv-btn--soft" id="home-reset-today">Khôi phục mẫu 18/12</button></div>' +
        '</div>';
    } else if (state.homeRolloverBanner === 'failed') {
      rolloverBannerHtml =
        '<div class="lv-banner lv-banner--warning" role="status">' +
        '<div class="lv-banner__content">' +
        icon('warn') +
        '<span>Đã sang ngày mới theo giờ Việt Nam nhưng chưa thể tự động cập nhật. Vui lòng tải lại trang.</span></div>' +
        '<div class="lv-banner__actions"><button type="button" class="lv-btn lv-btn--primary" id="home-retry-rollover">Thử lại</button></div>' +
        '</div>';
    }

    var holidayBadgesHtml = holidaysToday.length
      ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">' +
        holidaysToday
          .map(function (h) {
            return renderHolidayBadge(h) + ' <span style="font-size:0.875rem;font-weight:600">' + esc(h.title) + '</span>';
          })
          .join('') +
        '</div>'
      : '<p style="margin:10px 0 0;font-size:0.9375rem;color:var(--lv-color-text-secondary)">Không có ngày lễ trong danh sách đã công bố.</p>';

    var cellsHtml = gridData.cells
      .map(function (cell) {
        var classes = ['lv-cal-cell'];
        if (!cell.isCurrentMonth) classes.push('lv-cal-cell--outside');
        if (cell.weekday === 7) classes.push('lv-cal-cell--sun');
        if (cell.weekday === 6) classes.push('lv-cal-cell--sat');
        if (cell.isToday) classes.push('lv-cal-cell--today');
        if (cell.hasHoliday) classes.push('lv-cal-cell--holiday');
        if (cell.isBoundaryDisabled) classes.push('lv-cal-cell--disabled');

        var lunarCellText = cell.lunarFixture ? cell.lunarFixture.cellLunar : '·';
        var inner =
          '<span class="lv-cal-cell__solar lv-tabular">' +
          cell.solar.day +
          '</span>' +
          '<span class="lv-cal-cell__lunar lv-tabular">' +
          esc(lunarCellText) +
          '</span>' +
          (cell.hasHoliday ? '<span class="lv-cal-cell__dot" aria-hidden="true"></span>' : '');

        if (cell.isBoundaryDisabled) {
          return '<span class="' + classes.join(' ') + '" aria-disabled="true">' + inner + '</span>';
        }
        return (
          '<a class="' +
          classes.join(' ') +
          '" href="#/lich-ngay/' +
          cell.iso +
          '" aria-label="' +
          esc(D.WEEKDAY_NAMES_VI[cell.weekday] + ', ngày ' + D.formatDisplayDate(cell.solar) + (cell.isToday ? ', Hôm nay' : '')) +
          '">' +
          inner +
          '</a>'
        );
      })
      .join('');

    var upcoming = D.getSampleHolidaysForYear(today.year, state.include2026Overrides)
      .filter(function (h) {
        return h.significance !== 'monthly-observance' && D.compareSolarDates(h.solarDate, today) >= 0;
      })
      .slice(0, 4);

    if (!upcoming.length) {
      upcoming = D.getSampleHolidaysForYear(today.year, state.include2026Overrides)
        .filter(function (h) {
          return h.significance !== 'monthly-observance';
        })
        .slice(0, 4);
    }

    var upcomingHtml = upcoming
      .map(function (h) {
        var iso = D.formatIso(h.solarDate);
        return (
          '<li><a class="lv-holiday-link" href="#/lich-ngay/' +
          iso +
          '">' +
          '<div class="lv-holiday-date-pill lv-tabular"><strong>' +
          D.pad2(h.solarDate.day) +
          '/' +
          D.pad2(h.solarDate.month) +
          '</strong></div>' +
          '<div class="lv-holiday-body">' +
          '<span class="lv-holiday-title">' +
          esc(h.title) +
          '</span>' +
          '<div>' +
          renderHolidayBadge(h) +
          '</div>' +
          '</div>' +
          icon('chevronRight') +
          '</a></li>'
        );
      })
      .join('');

    return (
      '<h1 class="lv-sr-only">Hôm nay — ' +
      esc(weekdayText + ', ' + D.formatDisplayDate(today)) +
      '</h1>' +
      rolloverBannerHtml +
      renderDateNavigator({
        mode: 'day',
        targetBase: 'day',
        currentLabel: weekdayText + ', ' + D.formatDisplayDate(today),
        year: today.year,
        month: today.month,
        day: today.day,
        prevHref: prevRes.ok ? '#/lich-ngay/' + D.formatIso(prevRes.data) : null,
        nextHref: nextRes.ok ? '#/lich-ngay/' + D.formatIso(nextRes.data) : null,
        prevLabel: 'Ngày trước',
        nextLabel: 'Ngày sau',
        prevAria: 'Ngày trước',
        nextAria: 'Ngày sau',
        hideTodayButton: true
      }) +
      '<div class="lv-home-grid">' +
      '<section class="lv-card" aria-labelledby="home-hero-heading">' +
      motifSvg() +
      '<div class="lv-hero__top">' +
      '<span class="lv-badge lv-badge--today">Hôm nay (UTC+7)</span>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      '<h2 id="home-hero-heading" class="lv-sr-only">Thông tin lịch hôm nay</h2>' +
      '<div class="lv-hero__solar-block">' +
      '<span class="lv-hero__big-day lv-tabular">' +
      D.pad2(today.day) +
      '</span>' +
      '<div>' +
      '<div class="lv-hero__weekday' +
      (dow === 7 ? ' lv-hero__weekday--sunday' : '') +
      '">' +
      esc(weekdayText) +
      '</div>' +
      '<div class="lv-hero__month-year lv-tabular">Tháng ' +
      today.month +
      ' năm ' +
      today.year +
      ' (Dương lịch)</div>' +
      '</div>' +
      '</div>' +
      '<div class="lv-hero__lunar-block">' +
      '<div class="lv-hero__lunar-title">Âm lịch (Việt Nam UTC+7)</div>' +
      '<div class="lv-hero__lunar-date">' +
      '<span>' +
      esc(lunarInfo.text) +
      '</span>' +
      (lunarInfo.isLeapMonth ? '<span class="lv-badge lv-badge--leap">Tháng nhuận</span>' : '') +
      '</div>' +
      '<div style="font-size:0.8125rem;color:var(--lv-color-text-secondary);margin-top:4px">' +
      esc(lunarInfo.sourceTag) +
      '</div>' +
      holidayBadgesHtml +
      '</div>' +
      renderCulturalMiniBlocks() +
      '<div class="lv-hero__actions lv-hero__actions--row">' +
      '<a class="lv-btn lv-btn--primary" href="#/lich-ngay/' +
      todayIso +
      '">Xem chi tiết ngày ' +
      icon('arrowRight') +
      '</a>' +
      '<button type="button" class="lv-btn lv-btn--soft" id="home-sim-midnight">Mô phỏng qua 00:00 VN</button>' +
      '<button type="button" class="lv-btn lv-btn--soft" id="home-sim-midnight-fail">Mô phỏng lỗi Rollover</button>' +
      '</div>' +
      '</section>' +
      '<div class="lv-home-right">' +
      '<section class="lv-card lv-card--grid-flush" aria-labelledby="home-grid-heading">' +
      '<div class="lv-month-card-header">' +
      '<h2 id="home-grid-heading" class="lv-h3 lv-tabular" style="margin:0">Tháng ' +
      cm.month +
      ' năm ' +
      cm.year +
      '</h2>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="lv-btn lv-btn--soft lv-btn--icon" id="home-grid-prev" aria-label="Tháng trước trên lịch rút gọn"' +
      (prevMonthY < minY ? ' disabled aria-disabled="true"' : '') +
      '>' +
      icon('chevronLeft') +
      '</button>' +
      '<button type="button" class="lv-btn lv-btn--soft lv-btn--icon" id="home-grid-next" aria-label="Tháng sau trên lịch rút gọn"' +
      (nextMonthY > maxY ? ' disabled aria-disabled="true"' : '') +
      '>' +
      icon('chevronRight') +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="lv-cal-weekdays" aria-hidden="true">' +
      '<div class="lv-cal-weekday">T2</div><div class="lv-cal-weekday">T3</div><div class="lv-cal-weekday">T4</div>' +
      '<div class="lv-cal-weekday">T5</div><div class="lv-cal-weekday">T6</div>' +
      '<div class="lv-cal-weekday lv-cal-weekday--sat">T7</div><div class="lv-cal-weekday lv-cal-weekday--sun">CN</div>' +
      '</div>' +
      '<div class="lv-cal-grid lv-cal-grid--compact">' +
      cellsHtml +
      '</div>' +
      '<div class="lv-legend" style="justify-content:space-between">' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px">' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--today"></span>Hôm nay</span>' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--outside"></span>Tháng liền kề</span>' +
      '<span class="lv-legend__item"><span class="lv-cal-cell__dot"></span>Ngày lễ</span>' +
      '</div>' +
      '<a class="lv-btn lv-btn--secondary" href="#/lich-thang/' +
      cm.year +
      '/' +
      D.pad2(cm.month) +
      '">Xem lịch tháng ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      '</section>' +
      '<section class="lv-card" aria-labelledby="home-hol-heading">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">' +
      '<h2 id="home-hol-heading" class="lv-h3" style="margin:0">Ngày lễ sắp tới</h2>' +
      '<a href="#/ngay-le/' +
      today.year +
      '" style="font-size:0.9375rem;font-weight:600">Xem tất cả</a>' +
      '</div>' +
      '<ul class="lv-holiday-list">' +
      upcomingHtml +
      '</ul>' +
      '</section>' +
      '</div>' +
      '</div>' +
      renderSourceNote('general')
    );
  }

  /* ------------------------------------------------------------------
   * SCR-02: Lịch ngày chi tiết (#/lich-ngay/YYYY-MM-DD)
   * ------------------------------------------------------------------ */
  function renderDayScreen(date) {
    var iso = D.formatIso(date);
    var dow = D.getWeekday(date.year, date.month, date.day);
    var weekdayText = D.WEEKDAY_NAMES_VI[dow];
    var isToday = D.compareSolarDates(date, state.vnToday) === 0;
    var prevRes = D.addSolarDays(date, -1);
    var nextRes = D.addSolarDays(date, 1);
    var lunarInfo = getLunarDisplayForSolar(date);
    var holidays = D.getSampleHolidaysForYear(date.year, state.include2026Overrides).filter(function (h) {
      return D.compareSolarDates(h.solarDate, date) === 0;
    });

    var breadcrumbs = renderBreadcrumb([
      { label: 'Trang chủ', href: '#/' },
      { label: 'Lịch năm ' + date.year, href: '#/lich-nam/' + date.year },
      { label: 'Tháng ' + date.month, href: '#/lich-thang/' + date.year + '/' + D.pad2(date.month) + '?day=' + D.pad2(date.day) },
      { label: 'Ngày ' + D.formatDisplayDate(date) }
    ]);

    var holidayHtml = holidays.length
      ? '<ul class="lv-holiday-list" style="margin-top:12px">' +
        holidays
          .map(function (h) {
            return (
              '<li style="padding:10px;border:1px solid var(--lv-color-border-subtle);border-radius:8px;background:var(--lv-color-surface)">' +
              '<div style="font-weight:700;margin-bottom:4px">' +
              esc(h.title) +
              '</div>' +
              renderHolidayBadge(h) +
              (h.announcementRef ? '<div style="font-size:0.8125rem;color:var(--lv-color-text-secondary);margin-top:4px">Căn cứ: ' + esc(h.announcementRef) + '</div>' : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>'
      : '<p style="margin:10px 0 0;color:var(--lv-color-text-secondary)">Không có ngày lễ trong danh sách đã công bố.</p>';

    var copyFeedbackHtml = '';
    if (state.dayCopyState === 'success') {
      copyFeedbackHtml =
        '<div class="lv-banner lv-banner--success" role="status" aria-live="polite" style="margin-top:12px;margin-bottom:0">' +
        '<div class="lv-banner__content">' +
        icon('info') +
        '<span>Đã sao chép.</span></div></div>';
    } else if (state.dayCopyState === 'fallback') {
      copyFeedbackHtml =
        '<div class="lv-copy-fallback" role="status" aria-live="polite">' +
        '<span>Không thể sao chép tự động. Bạn có thể sao chép liên kết:</span>' +
        '<input type="text" readonly id="lv-day-copy-fallback-input" value="https://lichviet.example/lich-ngay/' +
        iso +
        '" aria-label="Liên kết ngày để sao chép thủ công" />' +
        '</div>';
    }

    // FR-07 InfoCard & HourTable
    var canChiHtml =
      state.fr07Mode === 'unavailable'
        ? '<div class="lv-cult-unavailable">Thông tin này đang được xác minh. <a href="#/gioi-thieu#van-hoa">Tìm hiểu quy chuẩn kiểm chứng</a></div>'
        : '<dl class="lv-kv-list">' +
          '<dt>Quy ước</dt><dd>Hệ A (vn-canchi-tet-lunar-v1) <span class="lv-proto-pill">Minh họa</span></dd>' +
          '<dt>Can Chi năm</dt><dd>Mẫu minh họa UI — Chờ fixture C07</dd>' +
          '<dt>Can Chi tháng</dt><dd>Mẫu minh họa UI — Chờ fixture C07</dd>' +
          '<dt>Can Chi ngày</dt><dd>Mẫu minh họa UI — Chờ fixture C07</dd>' +
          '<dt>Tiết khí</dt><dd>Mẫu minh họa UI (UTC+7) — Chờ fixture C08</dd>' +
          '</dl>';

    var hourSectionHtml = '';
    if (state.fr07Mode === 'verified') {
      var rows = D.DEMO_13_HOUR_SEGMENTS.map(function (seg) {
        var badgeCls = seg.type === 'good' ? 'lv-badge--verified' : 'lv-badge--commemoration';
        return (
          '<tr>' +
          '<td class="lv-tabular"><strong>' +
          esc(seg.range) +
          '</strong></td>' +
          '<td>' +
          esc(seg.chi) +
          '</td>' +
          '<td class="lv-hour-table__col-note">' +
          esc(seg.midnightLink) +
          '</td>' +
          '<td><span class="lv-badge ' +
          badgeCls +
          '">' +
          esc(seg.label) +
          '</span></td>' +
          '</tr>'
        );
      }).join('');
      hourSectionHtml =
        '<div class="lv-banner lv-banner--info" style="margin-bottom:12px">' +
        '<div class="lv-banner__content">' +
        icon('info') +
        '<span>Thông tin ngày tốt, giờ tốt dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo. (Mẫu minh họa mô hình H1 13 phân đoạn qua nửa đêm).</span></div>' +
        '</div>' +
        '<div class="lv-hour-table-wrap">' +
        '<table class="lv-hour-table">' +
        '<thead><tr><th>Khoảng giờ (UTC+7)</th><th>Giờ</th><th class="lv-hour-table__col-note">Xử lý qua nửa đêm</th><th>Trạng thái</th></tr></thead>' +
        '<tbody>' +
        rows +
        '</tbody></table></div>';
    } else {
      hourSectionHtml =
        '<div class="lv-cult-unavailable">' +
        '<strong>Trạng thái FR-07 (Giờ Hoàng đạo / Hắc đạo):</strong> Thông tin này đang được xác minh (<code>status: "unavailable"</code>). Hệ thống tuyệt đối không vẽ 12 giờ mẫu giả. ' +
        '<a href="#/gioi-thieu#van-hoa">Xem quy chuẩn kiểm chứng</a>' +
        '</div>';
    }

    return (
      breadcrumbs +
      renderDateNavigator({
        mode: 'day',
        targetBase: 'day',
        currentLabel: D.formatDisplayDate(date),
        year: date.year,
        month: date.month,
        day: date.day,
        prevHref: prevRes.ok ? '#/lich-ngay/' + D.formatIso(prevRes.data) : null,
        nextHref: nextRes.ok ? '#/lich-ngay/' + D.formatIso(nextRes.data) : null,
        prevLabel: 'Ngày trước',
        nextLabel: 'Ngày sau',
        prevAria: 'Ngày trước',
        nextAria: 'Ngày sau',
        todayHref: '#/',
        todayLabel: 'Hôm nay'
      }) +
      '<h1 class="lv-h1">Lịch ngày ' +
      D.formatDisplayDate(date) +
      ' — ' +
      esc(weekdayText) +
      '</h1>' +
      '<div class="lv-day-layout">' +
      '<section class="lv-card" aria-labelledby="day-hero-title">' +
      motifSvg() +
      '<div class="lv-hero__top">' +
      (isToday ? '<span class="lv-badge lv-badge--today">Hôm nay</span>' : '<span class="lv-badge lv-badge--commemoration">Ngày cố định (không nhảy qua 00:00)</span>') +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      '<h2 id="day-hero-title" class="lv-sr-only">Âm lịch và sự kiện</h2>' +
      '<div class="lv-hero__solar-block">' +
      '<span class="lv-hero__big-day lv-tabular">' +
      D.pad2(date.day) +
      '</span>' +
      '<div>' +
      '<div class="lv-hero__weekday' +
      (dow === 7 ? ' lv-hero__weekday--sunday' : '') +
      '">' +
      esc(weekdayText) +
      '</div>' +
      '<div class="lv-hero__month-year lv-tabular">Tháng ' +
      date.month +
      ' năm ' +
      date.year +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="lv-hero__lunar-block">' +
      '<div class="lv-hero__lunar-title">Âm lịch (DATA-CORE)</div>' +
      '<div class="lv-hero__lunar-date">' +
      '<span>' +
      esc(lunarInfo.text) +
      '</span>' +
      (lunarInfo.isLeapMonth ? '<span class="lv-badge lv-badge--leap">Tháng nhuận</span>' : '') +
      '</div>' +
      '<div style="font-size:0.8125rem;color:var(--lv-color-text-secondary);margin-top:4px">' +
      esc(lunarInfo.sourceTag) +
      '</div>' +
      holidayHtml +
      '</div>' +
      '<div class="lv-hero__actions lv-hero__actions--row">' +
      '<button type="button" class="lv-btn lv-btn--secondary" id="lv-copy-day-link" data-copy-url="https://lichviet.example/lich-ngay/' +
      iso +
      '">' +
      icon('copy') +
      '<span>Sao chép liên kết</span></button>' +
      '<button type="button" class="lv-btn lv-btn--soft" id="lv-copy-day-fallback-test">Mô phỏng lỗi Clipboard</button>' +
      '<a class="lv-btn lv-btn--soft" href="#/lich-thang/' +
      date.year +
      '/' +
      D.pad2(date.month) +
      '?day=' +
      D.pad2(date.day) +
      '">Xem lịch tháng ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      copyFeedbackHtml +
      '</section>' +
      '<section class="lv-card" aria-labelledby="day-info-title">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">' +
      '<h2 id="day-info-title" class="lv-h2" style="margin:0">Thông tin ngày</h2>' +
      '<span class="lv-badge ' +
      (state.fr07Mode === 'unavailable' ? 'lv-badge--unavailable' : 'lv-badge--verified') +
      '">' +
      (state.fr07Mode === 'unavailable' ? 'Chưa xác minh' : 'Mẫu minh họa') +
      '</span>' +
      '</div>' +
      canChiHtml +
      '<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--lv-color-border-subtle)">' +
      '<a href="#/gioi-thieu#nguon-du-lieu" style="display:inline-flex;align-items:center;gap:6px;font-weight:600">Phương pháp & nguồn dữ liệu ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      '</section>' +
      '</div>' +
      '<section class="lv-card" aria-labelledby="day-hours-title">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">' +
      '<h2 id="day-hours-title" class="lv-h2" style="margin:0">Giờ hoàng đạo (tham khảo)</h2>' +
      '<span class="lv-badge lv-badge--commemoration">Quy chuẩn H1 · 13 phân đoạn</span>' +
      '</div>' +
      hourSectionHtml +
      '</section>' +
      renderSourceNote('general')
    );
  }

  /* ------------------------------------------------------------------
   * SCR-03: Lịch tháng (#/lich-thang/YYYY/MM?day=DD)
   * ------------------------------------------------------------------ */
  function renderMonthScreen(year, month, selectedDay, invalidDayQuery) {
    var today = state.vnToday;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    var prevY = month === 1 ? year - 1 : year;
    var prevM = month === 1 ? 12 : month - 1;
    var nextY = month === 12 ? year + 1 : year;
    var nextM = month === 12 ? 1 : month + 1;

    var grid = D.buildMonthCells(year, month, today, state.include2026Overrides);
    var selectedDate = { year: year, month: month, day: selectedDay };
    var selectedIso = D.formatIso(selectedDate);
    var selectedDow = D.getWeekday(year, month, selectedDay);
    var selectedLunar = getLunarDisplayForSolar(selectedDate);
    var monthHolidays = D.getSampleHolidaysForYear(year, state.include2026Overrides).filter(function (h) {
      return h.solarDate.month === month && h.significance !== 'monthly-observance';
    });
    var selectedHolidays = D.getSampleHolidaysForYear(year, state.include2026Overrides).filter(function (h) {
      return D.compareSolarDates(h.solarDate, selectedDate) === 0;
    });

    var breadcrumbs = renderBreadcrumb([
      { label: 'Trang chủ', href: '#/' },
      { label: 'Lịch năm ' + year, href: '#/lich-nam/' + year },
      { label: 'Tháng ' + month + '/' + year }
    ]);

    var bannerHtml =
      invalidDayQuery && !state.dismissedBanner
        ? '<div class="lv-banner lv-banner--info" role="status">' +
          '<div class="lv-banner__content">' +
          icon('info') +
          '<span>Ngày trên liên kết không tồn tại trong tháng này; đang hiển thị ngày mặc định.</span></div>' +
          '<div class="lv-banner__actions"><button type="button" class="lv-btn lv-btn--soft" id="lv-dismiss-banner">Đóng</button></div>' +
          '</div>'
        : '';

    var cellsHtml = grid.cells
      .map(function (cell, idx) {
        var isSelected = cell.isCurrentMonth && cell.solar.day === selectedDay;
        var classes = ['lv-cal-cell'];
        if (!cell.isCurrentMonth) classes.push('lv-cal-cell--outside');
        if (cell.weekday === 7) classes.push('lv-cal-cell--sun');
        if (cell.weekday === 6) classes.push('lv-cal-cell--sat');
        if (cell.isToday) classes.push('lv-cal-cell--today');
        if (isSelected) classes.push('lv-cal-cell--selected');
        if (cell.hasHoliday) classes.push('lv-cal-cell--holiday');
        if (cell.isBoundaryDisabled) classes.push('lv-cal-cell--disabled');

        var lunarCell = cell.lunarFixture ? cell.lunarFixture.cellLunar : '·';
        var holShort = cell.holidays.length ? '<span class="lv-cal-cell__holiday-label">' + esc(cell.holidays[0].title) + '</span>' : '';
        var todayTag = cell.isToday ? '<span class="lv-cal-cell__today-tag">Hôm nay</span>' : '';

        var inner =
          '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:2px">' +
          '<span class="lv-cal-cell__solar lv-tabular">' +
          cell.solar.day +
          '</span>' +
          todayTag +
          (cell.hasHoliday ? '<span class="lv-cal-cell__dot" aria-hidden="true"></span>' : '') +
          '</div>' +
          '<span class="lv-cal-cell__lunar lv-tabular">' +
          esc(lunarCell) +
          '</span>' +
          holShort;

        var ariaLabel =
          D.WEEKDAY_NAMES_VI[cell.weekday] +
          ', ngày ' +
          D.formatDisplayDate(cell.solar) +
          (cell.isToday ? ', Hôm nay' : '') +
          (isSelected ? ', Đang chọn' : '') +
          (cell.holidays.length ? ', ' + cell.holidays[0].title : '');

        if (cell.isBoundaryDisabled) {
          return (
            '<div role="gridcell" aria-disabled="true" class="' +
            classes.join(' ') +
            '" aria-label="' +
            esc(D.formatDisplayDate(cell.solar) + ', ngoài phạm vi hỗ trợ') +
            '">' +
            inner +
            '</div>'
          );
        }

        if (cell.isCurrentMonth) {
          return (
            '<button type="button" role="gridcell" class="' +
            classes.join(' ') +
            '" data-grid-idx="' +
            idx +
            '" data-select-day="' +
            cell.solar.day +
            '" data-month-year="' +
            year +
            '-' +
            D.pad2(month) +
            '" tabindex="' +
            (isSelected ? '0' : '-1') +
            '" aria-selected="' +
            String(isSelected) +
            '" aria-label="' +
            esc(ariaLabel) +
            '">' +
            inner +
            '</button>'
          );
        }

        // Adjacent month valid cell -> pushes to adjacent month
        return (
          '<a role="gridcell" class="' +
          classes.join(' ') +
          '" data-grid-idx="' +
          idx +
          '" tabindex="-1" href="#/lich-thang/' +
          cell.solar.year +
          '/' +
          D.pad2(cell.solar.month) +
          '?day=' +
          D.pad2(cell.solar.day) +
          '" aria-label="' +
          esc(ariaLabel + ' (chuyển tháng liền kề)') +
          '">' +
          inner +
          '</a>'
        );
      })
      .join('');

    var monthHolHtml = monthHolidays.length
      ? '<ul class="lv-holiday-list">' +
        monthHolidays
          .map(function (h) {
            var iso = D.formatIso(h.solarDate);
            return (
              '<li><a class="lv-holiday-link" href="#/lich-ngay/' +
              iso +
              '">' +
              '<div class="lv-holiday-date-pill lv-tabular"><strong>' +
              D.formatDisplayDate(h.solarDate) +
              '</strong></div>' +
              '<div class="lv-holiday-body"><span class="lv-holiday-title">' +
              esc(h.title) +
              '</span><div>' +
              renderHolidayBadge(h) +
              '</div></div>' +
              icon('chevronRight') +
              '</a></li>'
            );
          })
          .join('') +
        '</ul>'
      : '<p style="margin:0;color:var(--lv-color-text-secondary)">Không có ngày lễ cố định nào trong tháng này theo danh sách đã công bố.</p>';

    return (
      breadcrumbs +
      bannerHtml +
      renderDateNavigator({
        mode: 'month',
        targetBase: 'month',
        currentLabel: 'Tháng ' + month + ' năm ' + year,
        year: year,
        month: month,
        day: selectedDay,
        prevHref: prevY >= minY ? '#/lich-thang/' + prevY + '/' + D.pad2(prevM) : null,
        nextHref: nextY <= maxY ? '#/lich-thang/' + nextY + '/' + D.pad2(nextM) : null,
        prevLabel: 'Tháng trước',
        nextLabel: 'Tháng sau',
        prevAria: 'Tháng trước',
        nextAria: 'Tháng sau',
        todayHref: '#/lich-thang/' + today.year + '/' + D.pad2(today.month),
        todayLabel: 'Tháng này'
      }) +
      '<div class="lv-month-layout">' +
      '<section class="lv-card lv-card--grid-flush" aria-labelledby="month-h1">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px">' +
      '<h1 id="month-h1" class="lv-h1 lv-tabular" style="margin:0">Lịch tháng ' +
      month +
      ' năm ' +
      year +
      '</h1>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      '<div role="grid" aria-labelledby="month-h1" id="lv-month-grid">' +
      '<div role="row" class="lv-cal-weekdays">' +
      '<div role="columnheader" class="lv-cal-weekday">T2</div>' +
      '<div role="columnheader" class="lv-cal-weekday">T3</div>' +
      '<div role="columnheader" class="lv-cal-weekday">T4</div>' +
      '<div role="columnheader" class="lv-cal-weekday">T5</div>' +
      '<div role="columnheader" class="lv-cal-weekday">T6</div>' +
      '<div role="columnheader" class="lv-cal-weekday lv-cal-weekday--sat">T7</div>' +
      '<div role="columnheader" class="lv-cal-weekday lv-cal-weekday--sun">CN</div>' +
      '</div>' +
      '<div role="rowgroup" class="lv-cal-grid">' +
      cellsHtml +
      '</div>' +
      '</div>' +
      '<div class="lv-legend">' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--today"></span>Hôm nay</span>' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--selected"></span>Đang chọn</span>' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--both"></span>Hôm nay & Đang chọn</span>' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--outside"></span>Tháng liền kề</span>' +
      '<span class="lv-legend__item"><span class="lv-cal-cell__dot"></span>Sự kiện</span>' +
      '<span class="lv-legend__item"><span class="lv-badge lv-badge--leap">N</span>Tháng nhuận</span>' +
      '</div>' +
      '</section>' +
      '<aside class="lv-card lv-detail-panel-sticky" aria-labelledby="month-panel-h2" aria-live="polite">' +
      motifSvg() +
      '<h2 id="month-panel-h2" class="lv-h2">Chi tiết ngày đã chọn</h2>' +
      '<div class="lv-hero__solar-block">' +
      '<span class="lv-hero__big-day lv-tabular" style="font-size:3.5rem">' +
      D.pad2(selectedDay) +
      '</span>' +
      '<div>' +
      '<div class="lv-hero__weekday' +
      (selectedDow === 7 ? ' lv-hero__weekday--sunday' : '') +
      '">' +
      esc(D.WEEKDAY_NAMES_VI[selectedDow]) +
      '</div>' +
      '<div class="lv-hero__month-year lv-tabular">' +
      D.formatDisplayDate(selectedDate) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="lv-hero__lunar-block">' +
      '<div class="lv-hero__lunar-title">Âm lịch</div>' +
      '<div class="lv-hero__lunar-date">' +
      '<span>' +
      esc(selectedLunar.text) +
      '</span>' +
      (selectedLunar.isLeapMonth ? '<span class="lv-badge lv-badge--leap">Tháng nhuận</span>' : '') +
      '</div>' +
      (selectedHolidays.length
        ? '<div style="margin-top:8px">' + selectedHolidays.map(renderHolidayBadge).join(' ') + '</div>'
        : '<p style="margin:8px 0 0;font-size:0.875rem;color:var(--lv-color-text-secondary)">Không có ngày lễ trong danh sách đã công bố.</p>') +
      '</div>' +
      renderCulturalMiniBlocks() +
      '<div class="lv-hero__actions">' +
      '<a class="lv-btn lv-btn--primary" href="#/lich-ngay/' +
      selectedIso +
      '">Xem chi tiết ngày ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      '</aside>' +
      '</div>' +
      '<section class="lv-card" style="margin-top:24px" aria-labelledby="month-hol-h2">' +
      '<h2 id="month-hol-h2" class="lv-h2 lv-tabular">Sự kiện trong tháng ' +
      month +
      '/' +
      year +
      '</h2>' +
      monthHolHtml +
      '</section>' +
      renderSourceNote('general')
    );
  }

  /* ------------------------------------------------------------------
   * SCR-04: Lịch năm (#/lich-nam/YYYY)
   * ------------------------------------------------------------------ */
  function renderYearScreen(year) {
    var today = state.vnToday;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    var holidays = D.getSampleHolidaysForYear(year, state.include2026Overrides);
    var majorHolidays = holidays.filter(function (h) {
      return h.significance === 'major' || h.category === 'public-holiday';
    });

    var breadcrumbs = renderBreadcrumb([{ label: 'Trang chủ', href: '#/' }, { label: 'Lịch năm ' + year }]);

    var monthsHtml = '';
    for (var m = 1; m <= 12; m++) {
      var isCurrentMonth = year === today.year && m === today.month;
      var firstDow = D.getWeekday(year, m, 1); // 1..7
      var lead = firstDow - 1;
      var daysCount = D.daysInSolarMonth(year, m);

      var daySpans = '';
      for (var i = 0; i < 42; i++) {
        var dayNum = i - lead + 1;
        if (dayNum < 1 || dayNum > daysCount) {
          daySpans += '<span class="lv-mini-day" aria-hidden="true"></span>';
        } else {
          var dow = ((i % 7) + 1); // 1..7
          var isToday = year === today.year && m === today.month && dayNum === today.day;
          var hasHol = holidays.some(function (h) {
            return h.solarDate.month === m && h.solarDate.day === dayNum && h.significance !== 'monthly-observance';
          });
          var dCls = ['lv-mini-day', 'lv-tabular'];
          if (dow === 7) dCls.push('lv-mini-day--sun');
          if (dow === 6) dCls.push('lv-mini-day--sat');
          if (hasHol) dCls.push('lv-mini-day--holiday');
          if (isToday) dCls.push('lv-mini-day--today');
          daySpans += '<span class="' + dCls.join(' ') + '">' + dayNum + '</span>';
        }
      }

      monthsHtml +=
        '<section class="lv-mini-month' +
        (isCurrentMonth ? ' lv-mini-month--current' : '') +
        '">' +
        '<h3 style="margin:0">' +
        '<a class="lv-mini-month__title-link" href="#/lich-thang/' +
        year +
        '/' +
        D.pad2(m) +
        '">' +
        '<span>Tháng ' +
        m +
        '</span>' +
        (isCurrentMonth ? '<span class="lv-badge lv-badge--today">Tháng này</span>' : icon('chevronRight')) +
        '</a></h3>' +
        '<div class="lv-mini-month__weekdays" aria-hidden="true">' +
        '<span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span>' +
        '<span style="color:var(--lv-color-text-primary)">T7</span><span style="color:var(--lv-color-weekend)">CN</span>' +
        '</div>' +
        '<div class="lv-mini-month__days">' +
        daySpans +
        '</div>' +
        '</section>';
    }

    var holItemsHtml = majorHolidays
      .map(function (h) {
        var iso = D.formatIso(h.solarDate);
        return (
          '<a class="lv-holiday-link" href="#/lich-ngay/' +
          iso +
          '">' +
          '<div class="lv-holiday-date-pill lv-tabular"><strong>' +
          D.pad2(h.solarDate.day) +
          '/' +
          D.pad2(h.solarDate.month) +
          '</strong></div>' +
          '<div class="lv-holiday-body"><span class="lv-holiday-title">' +
          esc(h.title) +
          '</span><div>' +
          renderHolidayBadge(h) +
          '</div></div>' +
          icon('chevronRight') +
          '</a>'
        );
      })
      .join('');

    return (
      breadcrumbs +
      renderDateNavigator({
        mode: 'year',
        targetBase: 'year',
        currentLabel: 'Năm ' + year + (D.isSolarLeapYear(year) ? ' (Năm nhuận dương)' : ''),
        year: year,
        prevHref: year - 1 >= minY ? '#/lich-nam/' + (year - 1) : null,
        nextHref: year + 1 <= maxY ? '#/lich-nam/' + (year + 1) : null,
        prevLabel: 'Năm trước',
        nextLabel: 'Năm sau',
        prevAria: 'Năm trước',
        nextAria: 'Năm sau',
        todayHref: '#/lich-nam/' + today.year,
        todayLabel: 'Năm nay'
      }) +
      '<section class="lv-card" aria-labelledby="year-h1">' +
      motifSvg() +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:12px">' +
      '<h1 id="year-h1" class="lv-h1 lv-tabular" style="margin:0">Lịch năm ' +
      year +
      '</h1>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      (D.isSolarLeapYear(year) ? '<span class="lv-badge lv-badge--verified">Có 29/02 (366 ngày)</span>' : '<span class="lv-badge lv-badge--commemoration">Năm thường (365 ngày)</span>') +
      '</div>' +
      '<h2 class="lv-sr-only">Tổng quan 12 tháng</h2>' +
      '<div class="lv-year-grid">' +
      monthsHtml +
      '</div>' +
      '<div class="lv-legend">' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--selected"></span>Hôm nay</span>' +
      '<span class="lv-legend__item"><span class="lv-legend__swatch lv-legend__swatch--today"></span>Tháng hiện tại</span>' +
      '<span class="lv-legend__item"><span class="lv-cal-cell__dot"></span>Ngày lễ / Sự kiện</span>' +
      '<span style="color:var(--lv-color-text-secondary)">Gợi ý bàn phím: chỉ 12 tiêu đề tháng nằm trong thứ tự Tab (AC-04.3).</span>' +
      '</div>' +
      '</section>' +
      '<section class="lv-card" style="margin-top:24px" aria-labelledby="year-hol-h2">' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">' +
      '<h2 id="year-hol-h2" class="lv-h2" style="margin:0">Ngày lễ và sự kiện nổi bật năm ' +
      year +
      '</h2>' +
      '<a class="lv-btn lv-btn--secondary" href="#/ngay-le/' +
      year +
      '">Xem tất cả ngày lễ ' +
      icon('arrowRight') +
      '</a>' +
      '</div>' +
      '<div class="lv-major-holidays-grid">' +
      holItemsHtml +
      '</div>' +
      '</section>' +
      renderSourceNote('holiday')
    );
  }

  /* ------------------------------------------------------------------
   * SCR-05: Đổi ngày âm dương (#/doi-ngay-am-duong)
   * ------------------------------------------------------------------ */
  function renderConverterScreen() {
    var c = state.converter;
    var isS2L = c.direction === 'solar-to-lunar';
    var vals = isS2L ? c.solar : c.lunar;
    var errs = c.fieldErrors;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;

    var breadcrumbs = renderBreadcrumb([{ label: 'Trang chủ', href: '#/' }, { label: 'Đổi ngày âm dương' }]);

    var monthOpts = '';
    for (var m = 1; m <= 12; m++) {
      monthOpts += '<option value="' + m + '"' + (Number(vals.month) === m ? ' selected' : '') + '>Tháng ' + m + '</option>';
    }

    var leapControlHtml = '';
    if (!isS2L) {
      var lunarYNum = Number(c.lunar.year);
      var hasLeap2033 = lunarYNum === 2033;
      leapControlHtml =
        '<div class="lv-field" style="margin-top:12px">' +
        '<span class="lv-field__label" id="conv-leap-label">Loại tháng âm lịch (tường minh — không dùng tháng 13) *</span>' +
        '<div class="lv-radio-group" role="radiogroup" aria-labelledby="conv-leap-label">' +
        '<label class="lv-radio-label"><input type="radio" name="conv-leap" value="0"' +
        (!c.lunar.isLeapMonth ? ' checked' : '') +
        ' /><span>Tháng thường</span></label>' +
        '<label class="lv-radio-label"><input type="radio" name="conv-leap" value="1"' +
        (c.lunar.isLeapMonth ? ' checked' : '') +
        ' /><span>Tháng nhuận</span></label>' +
        '</div>' +
        '<div style="font-size:0.8125rem;color:var(--lv-color-text-secondary)">' +
        (hasLeap2033
          ? 'Fixture 2033: có Tháng 11 nhuận (29 ngày, từ 22/12/2033 đến 19/01/2034).'
          : 'Chọn "Tháng nhuận" cho năm không có tháng nhuận đó sẽ trả lỗi 422 INVALID_LEAP_MONTH.') +
        '</div>' +
        (errs.isLeapMonth
          ? '<div id="err-isLeapMonth" class="lv-field__error" role="alert">' + icon('warn') + '<span>' + esc(errs.isLeapMonth) + '</span></div>'
          : '') +
        '</div>';
    }

    var resultHtml = '';
    if (c.formError) {
      resultHtml =
        '<div class="lv-banner lv-banner--error" role="alert" style="margin-bottom:0">' +
        '<div class="lv-banner__content">' +
        icon('warn') +
        '<span>' +
        esc(c.formError) +
        '</span></div>' +
        '</div>';
    } else if (c.result) {
      var res = c.result;
      if (res.kind === 'known') {
        var sIso = D.formatIso(res.solar);
        var sDow = D.WEEKDAY_NAMES_VI[D.getWeekday(res.solar.year, res.solar.month, res.solar.day)];
        var copyNotice = '';
        if (c.copyState === 'success') {
          copyNotice = '<div class="lv-banner lv-banner--success" style="margin-top:12px;margin-bottom:0"><div class="lv-banner__content">' + icon('info') + '<span>Đã sao chép.</span></div></div>';
        } else if (c.copyState === 'fallback') {
          copyNotice =
            '<div class="lv-copy-fallback"><span>Không thể sao chép tự động. Bạn có thể sao chép kết quả:</span>' +
            '<input type="text" readonly value="' +
            esc(res.copyText) +
            '" aria-label="Kết quả chuyển đổi để sao chép thủ công" /></div>';
        }
        resultHtml =
          '<div style="color:var(--lv-color-text-secondary);font-size:0.9375rem;margin-bottom:10px">' +
          'Đầu vào: <strong>' +
          esc(res.inputLabel) +
          '</strong>' +
          '</div>' +
          '<div style="padding:16px;border-radius:12px;background:var(--lv-color-surface-muted);border:1px solid var(--lv-color-border-subtle)">' +
          '<div class="lv-tabular" style="font-size:2rem;font-weight:700;color:var(--lv-color-primary);line-height:1.2">' +
          esc(res.headline) +
          '</div>' +
          '<div style="font-weight:600;margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
          '<span>' +
          esc(sDow + ' · Dương lịch: ' + D.formatDisplayDate(res.solar)) +
          '</span>' +
          (res.lunar.isLeapMonth ? '<span class="lv-badge lv-badge--leap">Tháng nhuận</span>' : '') +
          '</div>' +
          '<div style="font-size:0.875rem;color:var(--lv-color-text-secondary);margin-top:6px">' +
          esc(res.note) +
          '</div>' +
          '</div>' +
          '<div class="lv-btn-pair">' +
          '<a class="lv-btn lv-btn--primary" href="#/lich-ngay/' +
          sIso +
          '">Xem lịch ngày ' +
          icon('arrowRight') +
          '</a>' +
          '<button type="button" class="lv-btn lv-btn--secondary" id="conv-copy-btn">' +
          icon('copy') +
          '<span>Sao chép kết quả</span></button>' +
          '</div>' +
          copyNotice;
      } else {
        // Valid Gregorian date outside static prototype fixture table
        var validIso = D.formatIso(res.solar);
        var validDow = D.WEEKDAY_NAMES_VI[D.getWeekday(res.solar.year, res.solar.month, res.solar.day)];
        resultHtml =
          '<div class="lv-banner lv-banner--info" style="margin-bottom:12px">' +
          '<div class="lv-banner__content">' +
          icon('info') +
          '<span>Ngày hợp lệ trong phạm vi hỗ trợ (' +
          minY +
          '–' +
          maxY +
          '), nhưng nằm ngoài tập fixture tĩnh của Prototype U12. Phép quy đổi âm lịch thật sẽ chạy qua Calendar Engine (Phase C).</span></div></div>' +
          '<p style="margin:0 0 12px"><strong>Ngày dương đã kiểm tra:</strong> ' +
          esc(validDow + ', ' + D.formatDisplayDate(res.solar)) +
          '</p>' +
          '<a class="lv-btn lv-btn--primary" href="#/lich-ngay/' +
          validIso +
          '">Xem lịch ngày ' +
          D.formatDisplayDate(res.solar) +
          ' ' +
          icon('arrowRight') +
          '</a>';
      }
    } else {
      resultHtml =
        '<div class="lv-empty">' +
        'Chưa có kết quả. Nhập ngày, tháng, năm và bấm <strong>Đổi ngày</strong> để xem kết quả.' +
        '</div>';
    }

    return (
      breadcrumbs +
      '<div class="lv-converter-col">' +
      '<section class="lv-card" aria-labelledby="conv-h1">' +
      motifSvg() +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px">' +
      '<h1 id="conv-h1" class="lv-h1" style="margin:0">Đổi ngày âm dương</h1>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      '<div class="lv-tabs" role="tablist" aria-label="Chiều chuyển đổi">' +
      '<button type="button" role="tab" class="lv-tab" id="tab-s2l" data-conv-tab="solar-to-lunar" aria-selected="' +
      String(isS2L) +
      '">Dương → Âm</button>' +
      '<button type="button" role="tab" class="lv-tab" id="tab-l2s" data-conv-tab="lunar-to-solar" aria-selected="' +
      String(!isS2L) +
      '">Âm → Dương</button>' +
      '</div>' +
      '<form id="lv-conv-form" novalidate>' +
      '<div class="lv-form-grid-3">' +
      '<div class="lv-field">' +
      '<label class="lv-field__label" for="conv-day">Ngày *</label>' +
      '<input id="conv-day" name="day" type="text" inputmode="numeric" class="lv-input lv-tabular' +
      (errs.day ? ' lv-input--error' : '') +
      '" value="' +
      esc(vals.day) +
      '" aria-invalid="' +
      String(Boolean(errs.day)) +
      '"' +
      (errs.day ? ' aria-describedby="err-day"' : '') +
      ' />' +
      (errs.day ? '<div id="err-day" class="lv-field__error" role="alert">' + icon('warn') + '<span>' + esc(errs.day) + '</span></div>' : '') +
      '</div>' +
      '<div class="lv-field">' +
      '<label class="lv-field__label" for="conv-month">Tháng *</label>' +
      '<select id="conv-month" name="month" class="lv-select' +
      (errs.month ? ' lv-select--error' : '') +
      '" aria-invalid="' +
      String(Boolean(errs.month)) +
      '"' +
      (errs.month ? ' aria-describedby="err-month"' : '') +
      '>' +
      monthOpts +
      '</select>' +
      (errs.month ? '<div id="err-month" class="lv-field__error" role="alert">' + icon('warn') + '<span>' + esc(errs.month) + '</span></div>' : '') +
      '</div>' +
      '<div class="lv-field">' +
      '<label class="lv-field__label" for="conv-year">Năm (' +
      minY +
      '–' +
      maxY +
      ') *</label>' +
      '<input id="conv-year" name="year" type="text" inputmode="numeric" class="lv-input lv-tabular' +
      (errs.year ? ' lv-input--error' : '') +
      '" value="' +
      esc(vals.year) +
      '" aria-invalid="' +
      String(Boolean(errs.year)) +
      '"' +
      (errs.year ? ' aria-describedby="err-year"' : '') +
      ' />' +
      (errs.year ? '<div id="err-year" class="lv-field__error" role="alert">' + icon('warn') + '<span>' + esc(errs.year) + '</span></div>' : '') +
      '</div>' +
      '</div>' +
      leapControlHtml +
      '<div class="lv-btn-pair">' +
      '<button type="submit" class="lv-btn lv-btn--primary" id="conv-submit-btn"' +
      (c.isSubmitting ? ' disabled aria-disabled="true"' : '') +
      '>' +
      (c.isSubmitting ? 'Đang đổi ngày…' : 'Đổi ngày') +
      '</button>' +
      '<button type="button" class="lv-btn lv-btn--secondary" id="conv-reset-btn">Đặt lại</button>' +
      '</div>' +
      '</form>' +
      '<div class="lv-preset-bar">' +
      '<div style="font-size:0.8125rem;font-weight:600;color:var(--lv-color-text-secondary)">Nạp nhanh ca kiểm thử (Fixture & Lỗi 422):</div>' +
      '<div class="lv-preset-list">' +
      '<button type="button" class="lv-preset-chip" data-preset="tet1985">Dương → Âm: 21/01/1985</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="tet2007">Dương → Âm: 17/02/2007</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="leap2033">Âm → Dương: 01/11 nhuận 2033</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="err-feb31">Lỗi 422: 31/02/2026</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="err-1900">Lỗi 422: 29/02/1900</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="err-lunar30">Lỗi 422: 30/11 nhuận 2033</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="err-leap2026">Lỗi 422: 15/06 nhuận 2026</button>' +
      '<button type="button" class="lv-preset-chip" data-preset="err-oor">Lỗi 422: 01/01/1850</button>' +
      '</div>' +
      '</div>' +
      '</section>' +
      '<section class="lv-card" aria-labelledby="conv-res-h2" aria-live="polite">' +
      '<h2 id="conv-res-h2" class="lv-h2">Kết quả chuyển đổi</h2>' +
      resultHtml +
      '</section>' +
      renderSourceNote('general') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------
   * SCR-06: Ngày lễ & Sự kiện (#/ngay-le, #/ngay-le/YYYY)
   * ------------------------------------------------------------------ */
  function renderHolidaysScreen(year, category, includeMonthly, invalidQuery) {
    var today = state.vnToday;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    var hasOverrides = year === 2026 && state.include2026Overrides;
    var allEvents = D.getSampleHolidaysForYear(year, hasOverrides);

    var filtered = allEvents.filter(function (h) {
      if (!includeMonthly && h.significance === 'monthly-observance') return false;
      if (category === 'all') return true;
      return h.category === category;
    });

    var breadcrumbs = renderBreadcrumb([{ label: 'Trang chủ', href: '#/' }, { label: 'Ngày lễ năm ' + year }]);

    var queryBanner =
      invalidQuery && !state.dismissedBanner
        ? '<div class="lv-banner lv-banner--info" role="status">' +
          '<div class="lv-banner__content">' +
          icon('info') +
          '<span>Bộ lọc trên liên kết không hợp lệ nên đang hiển thị tất cả sự kiện.</span></div>' +
          '<div class="lv-banner__actions"><button type="button" class="lv-btn lv-btn--soft" id="lv-dismiss-banner">Đóng</button></div>' +
          '</div>'
        : '';

    var overrideBanner = hasOverrides
      ? '<div class="lv-banner lv-banner--info" style="margin-bottom:16px">' +
        '<div class="lv-banner__content">' +
        icon('info') +
        '<span>Lịch nghỉ bù và ngày làm việc hoán đổi hiển thị theo mẫu công bố minh họa (tham chiếu S05 §2.2), tách biệt rõ đối tượng áp dụng.</span></div>' +
        '<div class="lv-banner__actions"><a href="#/gioi-thieu#nguon-du-lieu" style="display:inline-flex;align-items:center;gap:4px;font-weight:600">Nguồn & phương pháp ' +
        icon('arrowRight') +
        '</a></div>' +
        '</div>'
      : '<div class="lv-banner lv-banner--warning" style="margin-bottom:16px">' +
        '<div class="lv-banner__content">' +
        icon('warn') +
        '<span>Chưa có thông báo lịch nghỉ bổ sung hoặc hoán đổi chính thức cho năm ' +
        year +
        '; danh sách dưới đây chỉ gồm các mốc cố định theo quy tắc đã công bố.</span></div>' +
        '<div class="lv-banner__actions"><a href="#/gioi-thieu#nguon-du-lieu" style="display:inline-flex;align-items:center;gap:4px;font-weight:600">Nguồn & phương pháp ' +
        icon('arrowRight') +
        '</a></div>' +
        '</div>';

    var cats = [
      { id: 'all', label: 'Tất cả' },
      { id: 'public-holiday', label: 'Ngày lễ' },
      { id: 'commemoration', label: 'Kỷ niệm' },
      { id: 'tradition', label: 'Truyền thống' }
    ];

    var filterHtml =
      '<div class="lv-filter-grid" role="group" aria-label="Lọc theo loại sự kiện">' +
      cats
        .map(function (c) {
          return (
            '<button type="button" class="lv-filter-pill" data-hol-cat="' +
            c.id +
            '" aria-pressed="' +
            String(category === c.id) +
            '">' +
            c.label +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '<label class="lv-toggle-label">' +
      '<input type="checkbox" id="hol-include-monthly"' +
      (includeMonthly ? ' checked' : '') +
      ' />' +
      '<span>Bao gồm Mùng 1 & Rằm hàng tháng (Minh họa bộ lọc)</span>' +
      '</label>';

    var groupsHtml = '';
    if (!filtered.length) {
      groupsHtml =
        '<div class="lv-empty">' +
        '<p style="margin:0 0 12px">Không có sự kiện thuộc nhóm này trong năm ' +
        year +
        '.</p>' +
        '<button type="button" class="lv-btn lv-btn--primary" id="hol-clear-filter">Xóa bộ lọc</button>' +
        '</div>';
    } else {
      for (var m = 1; m <= 12; m++) {
        var inMonth = filtered.filter(function (h) {
          return h.solarDate.month === m;
        });
        if (!inMonth.length) continue;
        var itemsHtml = inMonth
          .map(function (h) {
            var iso = D.formatIso(h.solarDate);
            return (
              '<li><a class="lv-holiday-link" href="#/lich-ngay/' +
              iso +
              '">' +
              '<div class="lv-holiday-date-pill lv-tabular"><strong>' +
              D.pad2(h.solarDate.day) +
              '/' +
              D.pad2(h.solarDate.month) +
              '</strong><div style="font-size:0.75rem;color:var(--lv-color-text-secondary)">' +
              h.solarDate.year +
              '</div></div>' +
              '<div class="lv-holiday-body">' +
              '<span class="lv-holiday-title">' +
              esc(h.title) +
              '</span>' +
              '<span class="lv-holiday-meta">' +
              esc(h.lunarText) +
              (h.announcementRef ? ' · ' + esc(h.announcementRef) : '') +
              '</span>' +
              '<div>' +
              renderHolidayBadge(h) +
              '</div>' +
              '</div>' +
              icon('chevronRight') +
              '</a></li>'
            );
          })
          .join('');
        groupsHtml +=
          '<section style="margin-top:20px" aria-labelledby="hol-month-' +
          m +
          '">' +
          '<h2 id="hol-month-' +
          m +
          '" class="lv-h3" style="padding-bottom:6px;border-bottom:1px solid var(--lv-color-border-subtle)">Tháng ' +
          m +
          '</h2>' +
          '<ul class="lv-holiday-list">' +
          itemsHtml +
          '</ul>' +
          '</section>';
      }
    }

    return (
      breadcrumbs +
      queryBanner +
      '<div class="lv-holidays-col">' +
      '<section class="lv-card" aria-labelledby="hol-h1">' +
      motifSvg() +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:14px">' +
      '<h1 id="hol-h1" class="lv-h1 lv-tabular" style="margin:0">Ngày lễ và sự kiện năm ' +
      year +
      '</h1>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      renderDateNavigator({
        mode: 'year',
        targetBase: 'holidays',
        currentLabel: 'Năm ' + year,
        year: year,
        prevHref: year - 1 >= minY ? '#/ngay-le/' + (year - 1) : null,
        nextHref: year + 1 <= maxY ? '#/ngay-le/' + (year + 1) : null,
        prevLabel: 'Năm trước',
        nextLabel: 'Năm sau',
        prevAria: 'Năm trước',
        nextAria: 'Năm sau',
        todayHref: '#/ngay-le/' + today.year,
        todayLabel: 'Năm nay'
      }) +
      filterHtml +
      overrideBanner +
      groupsHtml +
      renderSourceNote('holiday') +
      '</section>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------
   * SCR-07: Giới thiệu, Chính sách & Các trang lỗi
   * ------------------------------------------------------------------ */
  function renderAboutScreen() {
    var meta = D.PROTOTYPE_META;
    var breadcrumbs = renderBreadcrumb([{ label: 'Trang chủ', href: '#/' }, { label: 'Giới thiệu & Phương pháp' }]);
    var sourcesHtml = D.RULE_SOURCES.map(function (s) {
      return (
        '<div class="lv-cult-box">' +
        '<div style="font-weight:700;margin-bottom:4px">' +
        esc(s.title) +
        '</div>' +
        '<div style="font-size:0.875rem;color:var(--lv-color-text-secondary)">' +
        esc(s.publisher + ' · ' + s.version) +
        '</div>' +
        '<div style="font-size:0.875rem;margin-top:4px">' +
        esc(s.status) +
        '</div>' +
        '</div>'
      );
    }).join('');

    return (
      breadcrumbs +
      '<article class="lv-card lv-article-card" aria-labelledby="about-h1">' +
      motifSvg() +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:12px">' +
      '<h1 id="about-h1" class="lv-h1" style="margin:0">Giới thiệu Lịch Việt & Phương pháp tính lịch</h1>' +
      '<span class="lv-proto-pill">Minh họa</span>' +
      '</div>' +
      '<nav class="lv-toc" aria-label="Mục lục trang">' +
      '<button type="button" class="lv-toc__link" data-scroll-id="phuong-phap">Phương pháp</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="nguon-du-lieu">Nguồn dữ liệu</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="pham-vi">Phạm vi</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="van-hoa">Văn hóa & Ngày lễ</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="lien-he">Liên hệ</button>' +
      '</nav>' +
      '<div class="lv-prose">' +
      '<section id="phuong-phap" class="lv-article-section" style="border-top:0;margin-top:0;padding-top:0">' +
      '<h2 class="lv-h2">Phương pháp tính lịch</h2>' +
      '<p>Lịch Việt sử dụng chuẩn múi giờ <strong>Asia/Ho_Chi_Minh (UTC+7)</strong>, tuần bắt đầu từ <strong>Thứ Hai</strong>, và biểu diễn tháng nhuận âm lịch tường minh qua cờ <code>isLeapMonth</code> (tuyệt đối không dùng tháng 13).</p>' +
      '</section>' +
      '<section id="nguon-du-lieu" class="lv-article-section">' +
      '<h2 class="lv-h2">Nguồn dữ liệu & Phiên bản quy tắc</h2>' +
      '<p class="lv-tabular">Phiên bản quy tắc hiện tại: <strong>' +
      esc(meta.rulesVersion) +
      '</strong> · Engine: <strong>' +
      esc(meta.engineVersion) +
      '</strong></p>' +
      '<div class="lv-source-cards">' +
      sourcesHtml +
      '</div>' +
      '</section>' +
      '<section id="pham-vi" class="lv-article-section">' +
      '<h2 class="lv-h2">Phạm vi hỗ trợ & Giới hạn lịch sử</h2>' +
      '<p>Phạm vi mục tiêu đề xuất: <strong>' +
      meta.supportedSolarRange.minSolarYear +
      '–' +
      meta.supportedSolarRange.maxSolarYear +
      '</strong>. Phạm vi đã kiểm chứng hiện tại: <strong>Đang chờ hoàn tất đối chiếu 3 lớp tại Phase C (C03–C05) & Q01</strong>. Các mốc trước 13/06/1975 được quy chiếu hồi tố theo UTC+7 theo quy ước thiết kế ADR-005.</p>' +
      '</section>' +
      '<section id="van-hoa" class="lv-article-section">' +
      '<h2 class="lv-h2">Thông tin văn hóa dân gian & Ngày lễ</h2>' +
      '<p>Dữ liệu Can Chi (Hệ A), 24 Tiết khí và 12 Giờ Hoàng đạo/Hắc đạo (13 phân đoạn qua nửa đêm) chỉ hiển thị khi đạt Gate kiểm chứng FR-07; nếu chưa đạt, giao diện hiển thị trạng thái <code>unavailable</code> an toàn và không sinh dữ liệu giả.</p>' +
      '</section>' +
      '<section id="lien-he" class="lv-article-section">' +
      '<h2 class="lv-h2">Liên hệ & Báo lỗi dữ liệu</h2>' +
      '<p>Kênh email hỗ trợ chính thức (<code>SUPPORT_EMAIL</code>, TBD-09) sẽ được công bố trước khi mở staging/production tại Phase R01. Prototype không đặt email giả.</p>' +
      '</section>' +
      '</div>' +
      '<div class="lv-banner lv-banner--info" style="margin-top:24px;margin-bottom:0">' +
      '<div class="lv-banner__content">' +
      icon('info') +
      '<span>Xem thêm: <a href="#/chinh-sach">Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm ' +
      icon('arrowRight') +
      '</a></span></div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderPolicyScreen() {
    var breadcrumbs = renderBreadcrumb([{ label: 'Trang chủ', href: '#/' }, { label: 'Chính sách & Quyền riêng tư' }]);
    return (
      breadcrumbs +
      '<article class="lv-card lv-article-card" aria-labelledby="policy-h1">' +
      motifSvg() +
      '<h1 id="policy-h1" class="lv-h1">Chính sách dữ liệu, quyền riêng tư & miễn trừ trách nhiệm</h1>' +
      '<nav class="lv-toc" aria-label="Mục lục trang">' +
      '<button type="button" class="lv-toc__link" data-scroll-id="quyen-rieng-tu">Quyền riêng tư</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="du-lieu-nhat-ky">Nhật ký kỹ thuật</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="mien-tru-trach-nhiem">Miễn trừ trách nhiệm</button>' +
      '<button type="button" class="lv-toc__link" data-scroll-id="lien-he-chinh-sach">Liên hệ chính sách</button>' +
      '</nav>' +
      '<div class="lv-prose">' +
      '<section id="quyen-rieng-tu" class="lv-article-section" style="border-top:0;margin-top:0;padding-top:0">' +
      '<h2 class="lv-h2">Quyền riêng tư & Không thu thập dữ liệu cá nhân</h2>' +
      '<p>Phiên bản MVP không yêu cầu tài khoản đăng nhập, không lưu lịch sử tra cứu cá nhân và không tích hợp Google Analytics, pixel theo dõi hay quảng cáo bên thứ ba.</p>' +
      '</section>' +
      '<section id="du-lieu-nhat-ky" class="lv-article-section">' +
      '<h2 class="lv-h2">Nhật ký kỹ thuật hệ thống</h2>' +
      '<p>Hệ thống chỉ lưu nhật ký lỗi kỹ thuật ẩn danh (<code>requestId</code>, mã HTTP) để xử lý sự cố, không ghi dữ liệu cá nhân hay lộ chi tiết nội bộ.</p>' +
      '</section>' +
      '<section id="mien-tru-trach-nhiem" class="lv-article-section">' +
      '<h2 class="lv-h2">Miễn trừ trách nhiệm & Độ tin cậy dữ liệu</h2>' +
      '<p>Thông tin ngày tốt, giờ tốt, Can Chi dựa trên quan niệm văn hóa dân gian, chỉ mang tính tham khảo; không thay thế tư vấn pháp lý, y tế hoặc tài chính.</p>' +
      '</section>' +
      '<section id="lien-he-chinh-sach" class="lv-article-section">' +
      '<h2 class="lv-h2">Liên hệ về chính sách</h2>' +
      '<p>Mọi thắc mắc về nguồn dữ liệu và chính sách xin xem mục <a href="#/gioi-thieu#lien-he">Liên hệ & Báo lỗi dữ liệu</a>.</p>' +
      '</section>' +
      '</div>' +
      '<div class="lv-banner lv-banner--info" style="margin-top:24px;margin-bottom:0">' +
      '<div class="lv-banner__content">' +
      icon('info') +
      '<span>Xem thêm: <a href="#/gioi-thieu">Giới thiệu phương pháp tính lịch & Nguồn dữ liệu ' +
      icon('arrowRight') +
      '</a></span></div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderErrorScreen(resolved) {
    var today = state.vnToday;
    var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    var badgeText =
      resolved.kind === 'out-of-range-404'
        ? '404 · Ngoài phạm vi'
        : resolved.kind === 'invalid-date-404'
        ? '404 · Ngày không hợp lệ'
        : resolved.kind === 'service-unavailable-503'
        ? '503 · Tạm gián đoạn'
        : resolved.kind === 'unexpected-500'
        ? '500 · Lỗi hệ thống'
        : '404 · Không tìm thấy';

    var oorPickerHtml = '';
    if (resolved.kind === 'out-of-range-404') {
      oorPickerHtml =
        '<div style="margin:16px 0;padding:12px;border-radius:10px;background:var(--lv-color-surface-muted);border:1px solid var(--lv-color-border-subtle)">' +
        '<div style="font-weight:600;margin-bottom:8px">Nhảy nhanh tới năm hợp lệ (' +
        minY +
        '–' +
        maxY +
        '):</div>' +
        '<form id="lv-oor-jump-form" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
        '<label for="lv-oor-year-input" class="lv-sr-only">Năm hợp lệ</label>' +
        '<input id="lv-oor-year-input" class="lv-input lv-tabular" type="text" inputmode="numeric" value="' +
        today.year +
        '" style="width:120px" />' +
        '<button type="submit" class="lv-btn lv-btn--primary">Xem lịch năm</button>' +
        '</form>' +
        '<div id="lv-oor-err" class="lv-field__error" style="margin-top:6px"></div>' +
        '</div>';
    }

    var retryHtml =
      resolved.kind === 'service-unavailable-503' || resolved.kind === 'unexpected-500'
        ? '<button type="button" class="lv-btn lv-btn--primary" id="lv-err-retry">Thử lại</button>'
        : '';

    return (
      '<section class="lv-card lv-error-card" aria-labelledby="lv-error-title">' +
      '<div class="lv-error-grid">' +
      '<div class="lv-error-icon-wrap" aria-hidden="true">' +
      icon('warn') +
      '</div>' +
      '<div>' +
      '<span class="lv-badge lv-badge--danger" style="margin-bottom:10px">' +
      esc(badgeText) +
      '</span>' +
      '<h1 id="lv-error-title" class="lv-h1">' +
      esc(resolved.title) +
      '</h1>' +
      '<p style="margin:0 0 12px;color:var(--lv-color-text-secondary)">' +
      esc(resolved.message) +
      '</p>' +
      (resolved.requestId
        ? '<p class="lv-tabular" style="font-size:0.8125rem;color:var(--lv-color-text-secondary);margin:0 0 12px">Mã tham chiếu: <code>' +
          esc(resolved.requestId) +
          '</code> (Không hiển thị stack trace/SQL)</p>'
        : '') +
      oorPickerHtml +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">' +
      retryHtml +
      '<a class="lv-btn ' +
      (retryHtml ? 'lv-btn--secondary' : 'lv-btn--primary') +
      '" href="#/">Về Hôm nay</a>' +
      '<a class="lv-btn lv-btn--soft" href="#/lich-thang/' +
      today.year +
      '/' +
      D.pad2(today.month) +
      '">Lịch tháng hiện tại</a>' +
      '<a class="lv-btn lv-btn--soft" href="#/doi-ngay-am-duong">Đổi ngày âm dương</a>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  /* ------------------------------------------------------------------
   * Main Render & Event Wiring
   * ------------------------------------------------------------------ */
  function render() {
    var route = getRouteFromHash();
    var resolved = resolveRoute(route);
    if (resolved.screen === 'REDIRECT') {
      navigateTo(resolved.to, true);
      return;
    }

    var mainHtml = '';
    if (resolved.screen === 'SCR-01') mainHtml = renderHomeScreen();
    else if (resolved.screen === 'SCR-02') mainHtml = renderDayScreen(resolved.date);
    else if (resolved.screen === 'SCR-03') mainHtml = renderMonthScreen(resolved.year, resolved.month, resolved.selectedDay, resolved.invalidDayQuery);
    else if (resolved.screen === 'SCR-04') mainHtml = renderYearScreen(resolved.year);
    else if (resolved.screen === 'SCR-05') mainHtml = renderConverterScreen();
    else if (resolved.screen === 'SCR-06') mainHtml = renderHolidaysScreen(resolved.year, resolved.category, resolved.includeMonthly, resolved.invalidQuery);
    else if (resolved.screen === 'SCR-07-ABOUT') mainHtml = renderAboutScreen();
    else if (resolved.screen === 'SCR-07-POLICY') mainHtml = renderPolicyScreen();
    else mainHtml = renderErrorScreen(resolved);

    var root = document.getElementById('lv-app');
    root.innerHTML =
      '<a class="lv-skip-link" href="#main-content">Bỏ qua đến nội dung chính</a>' +
      renderPrototypeBar(route) +
      renderHeader(resolved.activeNav) +
      '<div class="lv-container">' +
      '<main id="main-content" tabindex="-1">' +
      mainHtml +
      '</main>' +
      '</div>' +
      renderFooter() +
      renderDrawer(resolved.activeNav) +
      renderDatePickerDialog();

    wireEvents(resolved);

    // Handle smooth scroll for anchor sections on SCR-07
    if (resolved.anchor) {
      var targetEl = document.getElementById(resolved.anchor);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
  }

  function wireEvents(resolved) {
    // Prototype toolbar events
    var fr07Sel = document.getElementById('proto-fr07-select');
    if (fr07Sel) {
      fr07Sel.addEventListener('change', function (e) {
        state.fr07Mode = e.target.value;
        render();
      });
    }
    var ovBtn = document.getElementById('proto-toggle-override');
    if (ovBtn) {
      ovBtn.addEventListener('click', function () {
        state.include2026Overrides = !state.include2026Overrides;
        render();
      });
    }
    var jumpSel = document.getElementById('proto-jump-state');
    if (jumpSel) {
      jumpSel.addEventListener('change', function (e) {
        if (e.target.value) navigateTo(e.target.value);
      });
    }
    var collapseBtn = document.getElementById('proto-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        state.protoBarCollapsed = !state.protoBarCollapsed;
        render();
      });
    }

    // Mobile Drawer open / close / focus trap
    var menuTrigger = document.getElementById('lv-mobile-menu-trigger');
    var drawerBackdrop = document.getElementById('lv-drawer-backdrop');
    var drawerClose = document.getElementById('lv-drawer-close');
    if (menuTrigger) {
      menuTrigger.addEventListener('click', function () {
        state.drawerOpen = true;
        state.drawerReturnFocusEl = menuTrigger;
        render();
        var closeBtn = document.getElementById('lv-drawer-close');
        if (closeBtn) closeBtn.focus();
      });
    }
    function closeDrawer() {
      state.drawerOpen = false;
      render();
      var trig = document.getElementById('lv-mobile-menu-trigger');
      if (trig) trig.focus();
    }
    if (drawerClose) {
      drawerClose.addEventListener('click', closeDrawer);
    }
    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('click', function (e) {
        if (e.target === drawerBackdrop) closeDrawer();
      });
      drawerBackdrop.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          state.drawerOpen = false;
        });
      });
    }

    // DatePicker dialog
    var openPickerBtn = document.getElementById('lv-open-picker');
    if (openPickerBtn) {
      openPickerBtn.addEventListener('click', function () {
        state.picker = {
          open: true,
          mode: openPickerBtn.getAttribute('data-picker-mode'),
          targetBase: openPickerBtn.getAttribute('data-picker-target'),
          year: Number(openPickerBtn.getAttribute('data-picker-year')),
          month: Number(openPickerBtn.getAttribute('data-picker-month')),
          day: Number(openPickerBtn.getAttribute('data-picker-day')),
          error: null,
          returnFocusEl: openPickerBtn
        };
        render();
        var yIn = document.getElementById('lv-pick-year');
        var dIn = document.getElementById('lv-pick-day') || document.getElementById('lv-pick-month') || yIn;
        if (dIn) dIn.focus();
      });
    }

    var pickerBackdrop = document.getElementById('lv-picker-backdrop');
    var pickerClose = document.getElementById('lv-picker-close');
    function closePicker() {
      state.picker.open = false;
      render();
      var btn = document.getElementById('lv-open-picker');
      if (btn) btn.focus();
    }
    if (pickerClose) pickerClose.addEventListener('click', closePicker);
    if (pickerBackdrop) {
      pickerBackdrop.addEventListener('click', function (e) {
        if (e.target === pickerBackdrop) closePicker();
      });
    }
    var pickerToday = document.getElementById('lv-picker-today');
    if (pickerToday) {
      pickerToday.addEventListener('click', function () {
        state.picker.open = false;
        if (state.picker.targetBase === 'month') navigateTo('#/lich-thang/' + state.vnToday.year + '/' + D.pad2(state.vnToday.month));
        else if (state.picker.targetBase === 'year') navigateTo('#/lich-nam/' + state.vnToday.year);
        else if (state.picker.targetBase === 'holidays') navigateTo('#/ngay-le/' + state.vnToday.year);
        else navigateTo('#/');
      });
    }
    var pickerForm = document.getElementById('lv-picker-form');
    if (pickerForm) {
      var pMonth = document.getElementById('lv-pick-month');
      var pDay = document.getElementById('lv-pick-day');
      var pYear = document.getElementById('lv-pick-year');
      if (pMonth && pDay) {
        pMonth.addEventListener('change', function () {
          state.picker.month = Number(pMonth.value);
          state.picker.year = Number(pYear.value) || state.picker.year;
          state.picker.day = Number(pDay.value);
          var maxD = D.daysInSolarMonth(state.picker.year, state.picker.month);
          if (state.picker.day > maxD) {
            state.picker.error = 'Tháng ' + state.picker.month + ' năm ' + state.picker.year + ' chỉ có ' + maxD + ' ngày. Vui lòng chọn lại ngày hợp lệ (không tự đổi sang tháng sau).';
          } else {
            state.picker.error = null;
          }
          render();
        });
      }
      pickerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var rawY = pYear.value.trim();
        if (!/^\d{4}$/.test(rawY)) {
          state.picker.error = 'Vui lòng nhập năm gồm 4 chữ số.';
          render();
          return;
        }
        var yVal = Number(rawY);
        var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
        var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
        if (yVal < minY || yVal > maxY) {
          state.picker.error = 'Chỉ hỗ trợ từ năm ' + minY + ' đến ' + maxY + '.';
          render();
          return;
        }
        if (state.picker.mode === 'year') {
          state.picker.open = false;
          navigateTo((state.picker.targetBase === 'holidays' ? '#/ngay-le/' : '#/lich-nam/') + yVal);
          return;
        }
        var mVal = Number(pMonth.value);
        if (state.picker.mode === 'month') {
          state.picker.open = false;
          navigateTo('#/lich-thang/' + yVal + '/' + D.pad2(mVal));
          return;
        }
        var dVal = Number(pDay.value);
        var check = D.validateSolarDateParts(yVal, mVal, dVal);
        if (!check.ok) {
          state.picker.year = yVal;
          state.picker.month = mVal;
          state.picker.day = dVal;
          state.picker.error = check.message;
          render();
          return;
        }
        state.picker.open = false;
        navigateTo('#/lich-ngay/' + D.formatIso(check.data));
      });
    }

    // Dismiss banner
    var dismissBtn = document.getElementById('lv-dismiss-banner');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () {
        state.dismissedBanner = true;
        render();
      });
    }

    // SCR-01 events
    var gPrev = document.getElementById('home-grid-prev');
    var gNext = document.getElementById('home-grid-next');
    if (gPrev) {
      gPrev.addEventListener('click', function () {
        var cm = state.homeCompactMonth;
        state.homeCompactMonth = cm.month === 1 ? { year: cm.year - 1, month: 12 } : { year: cm.year, month: cm.month - 1 };
        render();
      });
    }
    if (gNext) {
      gNext.addEventListener('click', function () {
        var cm = state.homeCompactMonth;
        state.homeCompactMonth = cm.month === 12 ? { year: cm.year + 1, month: 1 } : { year: cm.year, month: cm.month + 1 };
        render();
      });
    }
    var simMid = document.getElementById('home-sim-midnight');
    if (simMid) {
      simMid.addEventListener('click', function () {
        state.vnToday = { year: 2026, month: 12, day: 19 };
        state.homeRolloverBanner = 'updated';
        render();
      });
    }
    var simFail = document.getElementById('home-sim-midnight-fail');
    if (simFail) {
      simFail.addEventListener('click', function () {
        state.homeRolloverBanner = 'failed';
        render();
      });
    }
    var resetToday = document.getElementById('home-reset-today');
    if (resetToday) {
      resetToday.addEventListener('click', function () {
        state.vnToday = { year: 2026, month: 12, day: 18 };
        state.homeRolloverBanner = null;
        render();
      });
    }
    var retryRoll = document.getElementById('home-retry-rollover');
    if (retryRoll) {
      retryRoll.addEventListener('click', function () {
        state.vnToday = { year: 2026, month: 12, day: 19 };
        state.homeRolloverBanner = 'updated';
        render();
      });
    }

    // SCR-02 Copy Link
    var copyDayBtn = document.getElementById('lv-copy-day-link');
    if (copyDayBtn) {
      copyDayBtn.addEventListener('click', function () {
        var url = copyDayBtn.getAttribute('data-copy-url');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(url)
            .then(function () {
              state.dayCopyState = 'success';
              render();
            })
            .catch(function () {
              state.dayCopyState = 'fallback';
              render();
            });
        } else {
          state.dayCopyState = 'fallback';
          render();
        }
      });
    }
    var copyFallbackBtn = document.getElementById('lv-copy-day-fallback-test');
    if (copyFallbackBtn) {
      copyFallbackBtn.addEventListener('click', function () {
        state.dayCopyState = 'fallback';
        render();
      });
    }

    // SCR-03 Month Grid cell selection & Roving Tabindex (no scroll jump!)
    var monthGrid = document.getElementById('lv-month-grid');
    if (monthGrid && resolved.screen === 'SCR-03') {
      var cells = monthGrid.querySelectorAll('[data-select-day]');
      cells.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dayNum = Number(btn.getAttribute('data-select-day'));
          var targetHash = '#/lich-thang/' + resolved.year + '/' + D.pad2(resolved.month) + '?day=' + D.pad2(dayNum);
          window.history.replaceState(null, '', targetHash);
          render();
          // Restore focus to the exact selected cell without jumping to DayDetailPanel
          var newFocus = document.querySelector('#lv-month-grid [data-select-day="' + dayNum + '"]');
          if (newFocus) newFocus.focus({ preventScroll: true });
        });
      });

      monthGrid.addEventListener('keydown', function (e) {
        var active = document.activeElement;
        if (!active || !active.hasAttribute('data-grid-idx')) return;
        var idx = Number(active.getAttribute('data-grid-idx'));
        var nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = idx + 1;
        else if (e.key === 'ArrowLeft') nextIdx = idx - 1;
        else if (e.key === 'ArrowDown') nextIdx = idx + 7;
        else if (e.key === 'ArrowUp') nextIdx = idx - 7;
        else if (e.key === 'Home') nextIdx = idx - (idx % 7);
        else if (e.key === 'End') nextIdx = idx + (6 - (idx % 7));
        if (nextIdx !== null) {
          e.preventDefault();
          var targetCell = monthGrid.querySelector('[data-grid-idx="' + nextIdx + '"]');
          if (targetCell) targetCell.focus();
        }
      });
    }

    // SCR-05 Converter events
    if (resolved.screen === 'SCR-05') {
      document.querySelectorAll('[data-conv-tab]').forEach(function (tab) {
        tab.addEventListener('click', function () {
          var dir = tab.getAttribute('data-conv-tab');
          if (state.converter.direction !== dir) {
            state.converter.direction = dir;
            state.converter.result = null;
            state.converter.fieldErrors = {};
            state.converter.formError = null;
            state.converter.copyState = null;
            render();
          }
        });
        tab.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            state.converter.direction = state.converter.direction === 'solar-to-lunar' ? 'lunar-to-solar' : 'solar-to-lunar';
            state.converter.result = null;
            state.converter.fieldErrors = {};
            state.converter.formError = null;
            render();
            var activeTab = document.querySelector('[data-conv-tab="' + state.converter.direction + '"]');
            if (activeTab) activeTab.focus();
          }
        });
      });

      var cForm = document.getElementById('lv-conv-form');
      var cDay = document.getElementById('conv-day');
      var cMonth = document.getElementById('conv-month');
      var cYear = document.getElementById('conv-year');

      function clearStaleResult() {
        var bucket = state.converter.direction === 'solar-to-lunar' ? state.converter.solar : state.converter.lunar;
        if (cDay) bucket.day = cDay.value;
        if (cMonth) bucket.month = cMonth.value;
        if (cYear) bucket.year = cYear.value;
        if (state.converter.result || state.converter.formError || Object.keys(state.converter.fieldErrors).length) {
          state.converter.result = null;
          state.converter.formError = null;
          state.converter.fieldErrors = {};
          state.converter.copyState = null;
          // Re-render only result card smoothly without stealing input focus
          var resTitle = document.getElementById('conv-res-h2');
          if (resTitle && resTitle.parentElement) {
            resTitle.parentElement.innerHTML =
              '<h2 id="conv-res-h2" class="lv-h2">Kết quả chuyển đổi</h2>' +
              '<div class="lv-empty">Đã sửa dữ liệu đầu vào — kết quả cũ đã được xóa để tránh nhầm lẫn. Bấm <strong>Đổi ngày</strong> để tính lại.</div>';
          }
        }
      }

      if (cDay) cDay.addEventListener('input', clearStaleResult);
      if (cMonth) cMonth.addEventListener('change', clearStaleResult);
      if (cYear) cYear.addEventListener('input', clearStaleResult);

      document.querySelectorAll('input[name="conv-leap"]').forEach(function (radio) {
        radio.addEventListener('change', function () {
          state.converter.lunar.isLeapMonth = radio.value === '1';
          clearStaleResult();
        });
      });

      var resetBtn = document.getElementById('conv-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          if (state.converter.direction === 'solar-to-lunar') {
            state.converter.solar = { day: '', month: '1', year: '' };
          } else {
            state.converter.lunar = { day: '', month: '1', year: '', isLeapMonth: false };
          }
          state.converter.result = null;
          state.converter.fieldErrors = {};
          state.converter.formError = null;
          state.converter.copyState = null;
          render();
          var dayFocus = document.getElementById('conv-day');
          if (dayFocus) dayFocus.focus();
        });
      }

      document.querySelectorAll('[data-preset]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var p = chip.getAttribute('data-preset');
          state.converter.result = null;
          state.converter.fieldErrors = {};
          state.converter.formError = null;
          if (p === 'tet1985') {
            state.converter.direction = 'solar-to-lunar';
            state.converter.solar = { day: '21', month: '1', year: '1985' };
          } else if (p === 'tet2007') {
            state.converter.direction = 'solar-to-lunar';
            state.converter.solar = { day: '17', month: '2', year: '2007' };
          } else if (p === 'leap2033') {
            state.converter.direction = 'lunar-to-solar';
            state.converter.lunar = { day: '1', month: '11', year: '2033', isLeapMonth: true };
          } else if (p === 'err-feb31') {
            state.converter.direction = 'solar-to-lunar';
            state.converter.solar = { day: '31', month: '2', year: '2026' };
          } else if (p === 'err-1900') {
            state.converter.direction = 'solar-to-lunar';
            state.converter.solar = { day: '29', month: '2', year: '1900' };
          } else if (p === 'err-lunar30') {
            state.converter.direction = 'lunar-to-solar';
            state.converter.lunar = { day: '30', month: '11', year: '2033', isLeapMonth: true };
          } else if (p === 'err-leap2026') {
            state.converter.direction = 'lunar-to-solar';
            state.converter.lunar = { day: '15', month: '6', year: '2026', isLeapMonth: true };
          } else if (p === 'err-oor') {
            state.converter.direction = 'solar-to-lunar';
            state.converter.solar = { day: '1', month: '1', year: '1850' };
          }
          render();
          var sub = document.getElementById('conv-submit-btn');
          if (sub) sub.click();
        });
      });

      if (cForm) {
        cForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var isS2L = state.converter.direction === 'solar-to-lunar';
          var rawD = cDay.value.trim();
          var rawM = cMonth.value.trim();
          var rawY = cYear.value.trim();
          var errs = {};

          if (!/^\d+$/.test(rawD)) errs.day = 'Vui lòng nhập ngày là số nguyên hợp lệ.';
          if (!/^\d+$/.test(rawM)) errs.month = 'Vui lòng chọn tháng hợp lệ.';
          if (!/^\d{4}$/.test(rawY)) errs.year = 'Vui lòng nhập năm gồm 4 chữ số.';

          var dNum = Number(rawD);
          var mNum = Number(rawM);
          var yNum = Number(rawY);
          var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
          var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;

          if (isS2L) {
            state.converter.solar = { day: rawD, month: rawM, year: rawY };
            if (!Object.keys(errs).length) {
              var sCheck = D.validateSolarDateParts(yNum, mNum, dNum);
              if (!sCheck.ok) {
                if (sCheck.code === 'OUT_OF_SUPPORTED_RANGE') errs.year = sCheck.message;
                else errs.day = sCheck.message;
              }
            }
            if (Object.keys(errs).length) {
              state.converter.fieldErrors = errs;
              state.converter.result = null;
              render();
              var firstErr = document.querySelector('#lv-conv-form [aria-invalid="true"]');
              if (firstErr) firstErr.focus();
              return;
            }
            var iso = D.formatIso({ year: yNum, month: mNum, day: dNum });
            var fix = D.LUNAR_FIXTURES[iso];
            if (fix) {
              state.converter.result = {
                kind: 'known',
                solar: { year: yNum, month: mNum, day: dNum },
                lunar: fix.lunar,
                inputLabel: 'Dương lịch ' + D.formatDisplayDate({ year: yNum, month: mNum, day: dNum }),
                headline: fix.labelVi,
                note: fix.sourceTag,
                copyText: D.formatDisplayDate({ year: yNum, month: mNum, day: dNum }) + ' -> ' + fix.labelVi
              };
            } else {
              state.converter.result = {
                kind: 'outside-fixture',
                solar: { year: yNum, month: mNum, day: dNum }
              };
            }
            render();
          } else {
            var isLeap = state.converter.lunar.isLeapMonth;
            state.converter.lunar = { day: rawD, month: rawM, year: rawY, isLeapMonth: isLeap };
            if (!Object.keys(errs).length) {
              if (yNum < minY - 1 || yNum > maxY) {
                errs.year = 'Phạm vi hỗ trợ từ năm ' + minY + ' đến ' + maxY + '.';
              } else if (mNum < 1 || mNum > 12) {
                errs.month = 'Tháng âm lịch phải từ 1 đến 12 (không dùng tháng 13).';
              } else if (dNum < 1 || dNum > 30) {
                errs.day = 'Ngày âm lịch phải từ 1 đến 30.';
              } else if (isLeap && !(yNum === 2033 && mNum === 11)) {
                errs.isLeapMonth = 'Năm âm lịch ' + yNum + ' không có tháng ' + mNum + ' nhuận (trong tập fixture kiểm chứng 2033 có tháng 11 nhuận).';
              } else if (yNum === 2033 && mNum === 11 && isLeap && dNum > 29) {
                errs.day = 'Ngày ' + dNum + ' không tồn tại trong tháng 11 nhuận năm 2033 (tháng thiếu chỉ có 29 ngày).';
              }
            }
            if (Object.keys(errs).length) {
              state.converter.fieldErrors = errs;
              state.converter.result = null;
              render();
              var firstL = document.querySelector('#lv-conv-form [aria-invalid="true"]');
              if (firstL) firstL.focus();
              return;
            }
            var found = null;
            for (var i = 0; i < D.LUNAR_TO_SOLAR_FIXTURES.length; i++) {
              var item = D.LUNAR_TO_SOLAR_FIXTURES[i];
              if (item.lunar.year === yNum && item.lunar.month === mNum && item.lunar.day === dNum && item.lunar.isLeapMonth === isLeap) {
                found = item;
                break;
              }
            }
            if (found) {
              state.converter.result = {
                kind: 'known',
                solar: found.solar,
                lunar: found.lunar,
                inputLabel: 'Âm lịch ' + D.pad2(dNum) + '/' + D.pad2(mNum) + (isLeap ? ' nhuận' : '') + '/' + yNum,
                headline: D.formatDisplayDate(found.solar),
                note: found.note + ' (' + found.sourceTag + ')',
                copyText: 'Âm ' + D.pad2(dNum) + '/' + D.pad2(mNum) + (isLeap ? ' nhuận' : '') + '/' + yNum + ' -> Dương ' + D.formatDisplayDate(found.solar)
              };
            } else {
              state.converter.formError = 'Cặp ngày âm lịch này hợp lệ về cấu trúc nhưng chưa nằm trong tập fixture tĩnh của Prototype U12 (chỉ nạp mẫu 1985, 2007, 2033 nhuận 11).';
              state.converter.result = null;
            }
            render();
          }
        });
      }

      var convCopy = document.getElementById('conv-copy-btn');
      if (convCopy && state.converter.result && state.converter.result.copyText) {
        convCopy.addEventListener('click', function () {
          var txt = state.converter.result.copyText;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard
              .writeText(txt)
              .then(function () {
                state.converter.copyState = 'success';
                render();
              })
              .catch(function () {
                state.converter.copyState = 'fallback';
                render();
              });
          } else {
            state.converter.copyState = 'fallback';
            render();
          }
        });
      }
    }

    // SCR-06 Holidays filter events
    if (resolved.screen === 'SCR-06') {
      function updateHolQuery(cat, incM) {
        var qs = [];
        if (cat && cat !== 'all') qs.push('category=' + cat);
        if (incM) qs.push('includeMonthly=1');
        var target = '#/ngay-le/' + resolved.year + (qs.length ? '?' + qs.join('&') : '');
        navigateTo(target, true);
      }
      document.querySelectorAll('[data-hol-cat]').forEach(function (pill) {
        pill.addEventListener('click', function () {
          updateHolQuery(pill.getAttribute('data-hol-cat'), resolved.includeMonthly);
        });
      });
      var incToggle = document.getElementById('hol-include-monthly');
      if (incToggle) {
        incToggle.addEventListener('change', function () {
          updateHolQuery(resolved.category, incToggle.checked);
        });
      }
      var clearHol = document.getElementById('hol-clear-filter');
      if (clearHol) {
        clearHol.addEventListener('click', function () {
          navigateTo('#/ngay-le/' + resolved.year, true);
        });
      }
    }

    // SCR-07 TOC smooth scroll + Error handlers
    document.querySelectorAll('[data-scroll-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var el = document.getElementById(btn.getAttribute('data-scroll-id'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    var oorForm = document.getElementById('lv-oor-jump-form');
    if (oorForm) {
      oorForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('lv-oor-year-input');
        var val = inp.value.trim();
        var minY = D.PROTOTYPE_META.supportedSolarRange.minSolarYear;
        var maxY = D.PROTOTYPE_META.supportedSolarRange.maxSolarYear;
        if (!/^\d{4}$/.test(val) || Number(val) < minY || Number(val) > maxY) {
          document.getElementById('lv-oor-err').textContent = 'Vui lòng nhập năm trong khoảng ' + minY + '–' + maxY + '.';
          inp.focus();
          return;
        }
        navigateTo('#/lich-nam/' + val);
      });
    }

    var retryErr = document.getElementById('lv-err-retry');
    if (retryErr) {
      retryErr.addEventListener('click', function () {
        navigateTo('#/');
      });
    }
  }

  // Global Escape handler for Drawer / DatePicker + Focus Trap
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.picker.open) {
        state.picker.open = false;
        render();
        var openBtn = document.getElementById('lv-open-picker');
        if (openBtn) openBtn.focus();
      } else if (state.drawerOpen) {
        state.drawerOpen = false;
        render();
        var trig = document.getElementById('lv-mobile-menu-trigger');
        if (trig) trig.focus();
      }
      return;
    }

    if (e.key === 'Tab' && state.drawerOpen) {
      var drawer = document.getElementById('lv-mobile-drawer');
      if (!drawer) return;
      var focusables = drawer.querySelectorAll('button, a[href], [tabindex="0"]');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('hashchange', render);
  document.addEventListener('DOMContentLoaded', render);
})();
