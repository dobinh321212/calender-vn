/**
 * Lịch Việt — Prototype Data & Deterministic Gregorian Helpers (Task U12)
 * Pre-G02 UI/UX Prototype ONLY — NOT production Calendar Engine code.
 *
 * QUY TẮC DỮ LIỆU:
 * 1. Ngày dương lịch & thứ (T2=1..CN=7) dùng chuẩn toán học Gregorian ISO 8601 (src-gregorian-iso).
 * 2. Không nhúng thuật toán âm lịch giả hay dùng month = 13.
 * 3. Dữ liệu âm lịch / lễ / Can Chi / 13 khung giờ trong prototype CHỈ gồm:
 *    - Các ca fixture đã ghi trong docs/research/fixture-manifest.md (1985-01-21, 2007-02-17, 2033-12-22).
 *    - Dữ liệu minh họa UI (gắn nhãn "Minh họa") phục vụ demo luồng UX-F01..UX-F08.
 */
(function (global) {
  'use strict';

  var PROTOTYPE_META = {
    rulesVersion: 'vn-cal-2026.0-prototype',
    engineVersion: '0.1.0-design (Prototype)',
    timezone: 'Asia/Ho_Chi_Minh',
    supportedSolarRange: { minSolarYear: 1901, maxSolarYear: 2100 },
    verifiedSolarRange: null, // Chưa phát hành Engine (Pre-G02)
    supportEmail: null // TBD-09: Không dùng email giả
  };

  var WEEKDAY_NAMES_VI = {
    1: 'Thứ Hai',
    2: 'Thứ Ba',
    3: 'Thứ Tư',
    4: 'Thứ Năm',
    5: 'Thứ Sáu',
    6: 'Thứ Bảy',
    7: 'Chủ nhật'
  };

  function pad2(n) {
    return n < 10 ? '0' + String(n) : String(n);
  }

  function formatIso(d) {
    return String(d.year) + '-' + pad2(d.month) + '-' + pad2(d.day);
  }

  function formatDisplayDate(d) {
    return pad2(d.day) + '/' + pad2(d.month) + '/' + String(d.year);
  }

  function isSolarLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInSolarMonth(year, month) {
    if (month === 2) return isSolarLeapYear(year) ? 29 : 28;
    if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
    return 31;
  }

  /**
   * Strict Gregorian civil validation (No silent normalization: 31/02 stays invalid).
   */
  function validateSolarDateParts(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return { ok: false, code: 'INVALID_DATE', message: 'Ngày, tháng, năm phải là số nguyên hợp lệ.' };
    }
    if (month < 1 || month > 12) {
      return { ok: false, code: 'INVALID_DATE', message: 'Tháng dương lịch phải từ 1 đến 12.' };
    }
    var maxDay = daysInSolarMonth(year, month);
    if (day < 1 || day > maxDay) {
      return {
        ok: false,
        code: 'INVALID_DATE',
        message: 'Tháng ' + month + ' năm ' + year + ' chỉ có tối đa ' + maxDay + ' ngày (không có ngày ' + day + ').'
      };
    }
    var minY = PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = PROTOTYPE_META.supportedSolarRange.maxSolarYear;
    if (year < minY || year > maxY) {
      return {
        ok: false,
        code: 'OUT_OF_SUPPORTED_RANGE',
        message: 'Phạm vi hiện tại hỗ trợ từ năm ' + minY + ' đến năm ' + maxY + '.'
      };
    }
    return { ok: true, data: { year: year, month: month, day: day } };
  }

  function parseIsoDateStrict(str) {
    if (typeof str !== 'string') {
      return { ok: false, code: 'INVALID_DATE', message: 'Định dạng ngày không hợp lệ.' };
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (!m) {
      return {
        ok: false,
        code: 'INVALID_DATE',
        message: 'Đường dẫn ngày phải đúng định dạng YYYY-MM-DD (ví dụ 2026-12-18).'
      };
    }
    return validateSolarDateParts(Number(m[1]), Number(m[2]), Number(m[3]));
  }

  /**
   * Tomohiko Sakamoto / Rata Die civil weekday: Mon=1 .. Sun=7
   */
  function getWeekday(year, month, day) {
    var t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    var y = month < 3 ? year - 1 : year;
    var dow0 = (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[month - 1] + day) % 7;
    // dow0: 0=Sun, 1=Mon .. 6=Sat => Mon=1..Sun=7
    return dow0 === 0 ? 7 : dow0;
  }

  function solarToJdn(d) {
    var a = Math.floor((14 - d.month) / 12);
    var y = d.year + 4800 - a;
    var m = d.month + 12 * a - 3;
    return d.day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  }

  function jdnToSolar(jdn) {
    var a = jdn + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor((146097 * b) / 4);
    var d = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor((1461 * d) / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { year: year, month: month, day: day };
  }

  function addSolarDays(d, delta) {
    var next = jdnToSolar(solarToJdn(d) + delta);
    return validateSolarDateParts(next.year, next.month, next.day);
  }

  function compareSolarDates(a, b) {
    if (a.year !== b.year) return a.year < b.year ? -1 : 1;
    if (a.month !== b.month) return a.month < b.month ? -1 : 1;
    if (a.day !== b.day) return a.day < b.day ? -1 : 1;
    return 0;
  }

  /**
   * Verified & Labeled Demo Lunar Fixtures (NO invented runtime formula!)
   * Each record marks sourceTag clearly.
   */
  var LUNAR_FIXTURES = {
    '1985-01-21': {
      lunar: { year: 1985, month: 1, day: 1, isLeapMonth: false },
      labelVi: 'Mùng 1 tháng 1 năm 1985 (Ất Sửu)',
      cellLunar: '1/1',
      sourceTag: 'Fixture đối chiếu (Lê Thành Lân / NASA UT+7)',
      isDemoPlaceholder: false
    },
    '2007-02-17': {
      lunar: { year: 2007, month: 1, day: 1, isLeapMonth: false },
      labelVi: 'Mùng 1 tháng 1 năm 2007 (Đinh Hợi)',
      cellLunar: '1/1',
      sourceTag: 'Fixture đối chiếu (Lê Thành Lân / NASA UT+7)',
      isDemoPlaceholder: false
    },
    '2033-12-22': {
      lunar: { year: 2033, month: 11, day: 1, isLeapMonth: true },
      labelVi: 'Mùng 1 tháng 11 nhuận năm 2033',
      cellLunar: '1/11N',
      sourceTag: 'Fixture đối chiếu (Hoàng Xuân Hãn / NASA UT+7)',
      isDemoPlaceholder: false
    },
    '2034-01-19': {
      lunar: { year: 2033, month: 11, day: 29, isLeapMonth: true },
      labelVi: 'Ngày 29 tháng 11 nhuận năm 2033',
      cellLunar: '29',
      sourceTag: 'Fixture đối chiếu (Tháng 11 nhuận 2033 có 29 ngày)',
      isDemoPlaceholder: false
    },
    '2026-12-18': {
      lunar: { year: 2026, month: 11, day: 10, isLeapMonth: false },
      labelVi: 'Minh họa UI — Âm lịch gắn nhãn mẫu (chờ Engine Phase C)',
      cellLunar: '10*',
      sourceTag: 'Nhãn minh họa UI Prototype (không phải output Engine thật)',
      isDemoPlaceholder: true
    },
    '2026-12-19': {
      lunar: { year: 2026, month: 11, day: 11, isLeapMonth: false },
      labelVi: 'Minh họa UI — Âm lịch gắn nhãn mẫu (chờ Engine Phase C)',
      cellLunar: '11*',
      sourceTag: 'Nhãn minh họa UI Prototype (không phải output Engine thật)',
      isDemoPlaceholder: true
    }
  };

  /**
   * Sample Lunar-to-Solar Reverse Lookup Table for SCR-05 Converter Demo
   */
  var LUNAR_TO_SOLAR_FIXTURES = [
    {
      lunar: { year: 1985, month: 1, day: 1, isLeapMonth: false },
      solar: { year: 1985, month: 1, day: 21 },
      note: 'Tết Ất Sửu 1985 tại Việt Nam (UTC+7), lệch 1 tháng so với Trung Quốc (20/02/1985).',
      sourceTag: 'Fixture đối chiếu (fixture-manifest.md §4.3)'
    },
    {
      lunar: { year: 2007, month: 1, day: 1, isLeapMonth: false },
      solar: { year: 2007, month: 2, day: 17 },
      note: 'Tết Đinh Hợi 2007 tại Việt Nam (UTC+7), lệch 1 ngày so với Trung Quốc (18/02/2007).',
      sourceTag: 'Fixture đối chiếu (fixture-manifest.md §4.3)'
    },
    {
      lunar: { year: 2033, month: 11, day: 1, isLeapMonth: true },
      solar: { year: 2033, month: 12, day: 22 },
      note: 'Mùng 1 tháng 11 nhuận năm 2033 (tháng 29 ngày, kết thúc 19/01/2034 dương lịch).',
      sourceTag: 'Fixture đối chiếu (fixture-manifest.md §4.5)'
    },
    {
      lunar: { year: 2033, month: 11, day: 29, isLeapMonth: true },
      solar: { year: 2034, month: 1, day: 19 },
      note: 'Ngày cuối tháng 11 nhuận năm 2033 (tháng thiếu 29 ngày).',
      sourceTag: 'Fixture đối chiếu (fixture-manifest.md §4.5)'
    }
  ];

  /**
   * Sample Lunar Month Options per year for SCR-05 Âm -> Dương
   */
  function getSampleLunarMonthOptions(lunarYear) {
    var opts = [];
    for (var m = 1; m <= 12; m++) {
      opts.push({
        month: m,
        isLeapMonth: false,
        daysInMonth: m === 11 && lunarYear === 2033 ? 30 : 29,
        label: 'Tháng ' + m
      });
      if (lunarYear === 2033 && m === 11) {
        opts.push({
          month: 11,
          isLeapMonth: true,
          daysInMonth: 29,
          label: 'Tháng 11 nhuận (29 ngày — Fixture 2033)'
        });
      }
    }
    return opts;
  }

  /**
   * Sample Holidays (Solar fixed + S05 documented examples + Demo labeled items)
   * Explicitly separates public-holiday, commemoration, tradition, monthly-observance, annotate-swap.
   */
  function getSampleHolidaysForYear(year, includeOverrides) {
    var list = [
      {
        id: 'hol-' + year + '-01-01',
        ruleKey: 'tet-duong-lich',
        title: 'Tết Dương lịch',
        solarDate: { year: year, month: 1, day: 1 },
        lunarText: 'Theo lịch dương 01/01',
        category: 'public-holiday',
        dateBasis: 'solar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-vn-labor-code-2019']
      },
      {
        id: 'hol-' + year + '-03-08',
        ruleKey: 'quoc-te-phu-nu',
        title: 'Ngày Quốc tế Phụ nữ',
        solarDate: { year: year, month: 3, day: 8 },
        lunarText: 'Theo lịch dương 08/03',
        category: 'commemoration',
        dateBasis: 'solar',
        isOfficialDayOff: false,
        significance: 'standard',
        sourceIds: ['src-editorial-vn']
      },
      {
        id: 'hol-' + year + '-04-30',
        ruleKey: 'ngay-chien-thang',
        title: 'Ngày Chiến thắng 30/4',
        solarDate: { year: year, month: 4, day: 30 },
        lunarText: 'Theo lịch dương 30/04',
        category: 'public-holiday',
        dateBasis: 'solar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-vn-labor-code-2019']
      },
      {
        id: 'hol-' + year + '-05-01',
        ruleKey: 'quoc-te-lao-dong',
        title: 'Ngày Quốc tế Lao động 1/5',
        solarDate: { year: year, month: 5, day: 1 },
        lunarText: 'Theo lịch dương 01/05',
        category: 'public-holiday',
        dateBasis: 'solar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-vn-labor-code-2019']
      },
      {
        id: 'hol-' + year + '-09-02',
        ruleKey: 'quoc-khanh',
        title: 'Ngày Quốc khánh nước CHXHCN Việt Nam',
        solarDate: { year: year, month: 9, day: 2 },
        lunarText: 'Theo lịch dương 02/09',
        category: 'public-holiday',
        dateBasis: 'solar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-vn-labor-code-2019']
      },
      {
        id: 'hol-' + year + '-11-20',
        ruleKey: 'nha-giao-viet-nam',
        title: 'Ngày Nhà giáo Việt Nam',
        solarDate: { year: year, month: 11, day: 20 },
        lunarText: 'Theo lịch dương 20/11',
        category: 'commemoration',
        dateBasis: 'solar',
        isOfficialDayOff: false,
        significance: 'standard',
        sourceIds: ['src-editorial-vn']
      }
    ];

    // Special verified historical lunar holidays for 1985 and 2007 (pre-2019 BLLĐ note for Gio To etc.)
    if (year === 1985) {
      list.push({
        id: 'hol-1985-tet',
        ruleKey: 'tet-nguyen-dan',
        title: 'Mùng 1 Tết Ất Sửu 1985 (Fixture đối chiếu UTC+7)',
        solarDate: { year: 1985, month: 1, day: 21 },
        lunarText: '01/01 Âm lịch (Ất Sửu)',
        category: 'public-holiday',
        dateBasis: 'lunar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-le-thanh-lan', 'src-nasa-phases']
      });
    }
    if (year === 2007) {
      list.push({
        id: 'hol-2007-tet',
        ruleKey: 'tet-nguyen-dan',
        title: 'Mùng 1 Tết Đinh Hợi 2007 (Fixture đối chiếu UTC+7)',
        solarDate: { year: 2007, month: 2, day: 17 },
        lunarText: '01/01 Âm lịch (Đinh Hợi)',
        category: 'public-holiday',
        dateBasis: 'lunar',
        isOfficialDayOff: true,
        significance: 'major',
        sourceIds: ['src-le-thanh-lan', 'src-nasa-phases']
      });
    }

    // Demo-only illustrative items for 2026 (clearly tagged Minh họa)
    if (year === 2026) {
      list.push({
        id: 'hol-2026-demo-trad',
        ruleKey: 'demo-tradition',
        title: 'Mẫu lễ truyền thống (Minh họa UI — chờ Engine Phase C quy đổi ngày âm)',
        solarDate: { year: 2026, month: 12, day: 18 },
        lunarText: 'Mẫu minh họa UI Prototype',
        category: 'tradition',
        dateBasis: 'lunar',
        isOfficialDayOff: false,
        significance: 'standard',
        sourceIds: ['prototype-demo']
      });
      list.push({
        id: 'hol-2026-demo-monthly',
        ruleKey: 'monthly-observance-demo',
        title: 'Mẫu Mùng 1 / Rằm Âm lịch (Minh họa bộ lọc)',
        solarDate: { year: 2026, month: 12, day: 24 },
        lunarText: 'Mẫu minh họa Mùng 1 / Rằm',
        category: 'tradition',
        dateBasis: 'lunar',
        isOfficialDayOff: false,
        significance: 'monthly-observance',
        sourceIds: ['prototype-demo']
      });
      if (includeOverrides) {
        list.push({
          id: 'hol-2026-swap-08-22',
          ruleKey: 'swap-workday-08-22',
          title: 'Ngày làm việc bù cho Thứ Hai 31/08/2026 (Minh họa annotate-swap)',
          solarDate: { year: 2026, month: 8, day: 22 },
          lunarText: 'Theo thông báo hoán đổi (S05 §2.2)',
          category: 'public-holiday',
          dateBasis: 'official-announcement',
          overrideType: 'annotate-swap',
          isOfficialDayOff: false,
          appliesTo: 'public-sector',
          announcementRef: '9441/TB-BNV (Mẫu tham chiếu S05)',
          significance: 'standard',
          sourceIds: ['src-gov-demo']
        });
        list.push({
          id: 'hol-2026-swap-08-31',
          ruleKey: 'holiday-off-08-31',
          title: 'Nghỉ hoán đổi dịp Quốc khánh 2/9 (Minh họa HolidayOverride)',
          solarDate: { year: 2026, month: 8, day: 31 },
          lunarText: 'Công chức, viên chức (Mẫu S05)',
          category: 'public-holiday',
          dateBasis: 'official-announcement',
          overrideType: 'add-day-off',
          isOfficialDayOff: true,
          appliesTo: 'public-sector',
          announcementRef: '9441/TB-BNV (Mẫu tham chiếu S05)',
          significance: 'major',
          sourceIds: ['src-gov-demo']
        });
      }
    }

    // Before 2007 example for historical legal accuracy (10/03 lunar not official day off)
    if (year === 1995) {
      list.push({
        id: 'hol-1995-hung-vuong-prelaw',
        ruleKey: 'gio-to-pre-2007',
        title: 'Giỗ Tổ Hùng Vương (Mẫu minh họa trước hiệu lực nghỉ luật định 2007)',
        solarDate: { year: 1995, month: 4, day: 9 },
        lunarText: '10/03 Âm lịch (Mẫu minh họa trước Luật 74/2006/QH11)',
        category: 'public-holiday',
        dateBasis: 'lunar',
        isOfficialDayOff: false,
        significance: 'standard',
        sourceIds: ['src-vn-labor-pre-2007']
      });
    }

    list.sort(function (a, b) {
      return compareSolarDates(a.solarDate, b.solarDate);
    });
    return list;
  }

  /**
   * FR-07 Illustrative H1 13-Segment Civil-Day Hours (ONLY shown when reviewer toggles FR-07 to "verified" for UI demo)
   * Explicitly labeled "Minh họa" — NOT real astronomical/cultural calculation.
   */
  var DEMO_13_HOUR_SEGMENTS = [
    { range: '00:00 – 01:00', chi: 'Tý', midnightLink: 'Tý đầu ngày (00:00–01:00)', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '01:00 – 03:00', chi: 'Sửu', midnightLink: '—', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '03:00 – 05:00', chi: 'Dần', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '05:00 – 07:00', chi: 'Mão', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '07:00 – 09:00', chi: 'Thìn', midnightLink: '—', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '09:00 – 11:00', chi: 'Tỵ', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '11:00 – 13:00', chi: 'Ngọ', midnightLink: '—', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '13:00 – 15:00', chi: 'Mùi', midnightLink: '—', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '15:00 – 17:00', chi: 'Thân', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '17:00 – 19:00', chi: 'Dậu', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '19:00 – 21:00', chi: 'Tuất', midnightLink: '—', type: 'good', label: 'Giờ Hoàng đạo' },
    { range: '21:00 – 23:00', chi: 'Hợi', midnightLink: '—', type: 'other', label: 'Giờ Hắc đạo' },
    { range: '23:00 – 24:00', chi: 'Tý', midnightLink: 'Tý cuối ngày (nối sang hôm sau)', type: 'good', label: 'Giờ Hoàng đạo' }
  ];

  var RULE_SOURCES = [
    {
      id: 'src-gregorian-iso',
      title: 'Chuẩn lịch Gregorian (ISO 8601 / Toán học ngày dân dụng)',
      publisher: 'ISO / Chuẩn quốc tế',
      version: 'ISO-8601',
      status: 'Đang dùng trực tiếp trong Prototype (ngày dương, thứ, năm nhuận dương)'
    },
    {
      id: 'src-nasa-phases',
      title: 'Six Millennium Catalog of Phases of the Moon (UT + 7h)',
      publisher: 'NASA / Fred Espenak',
      version: '1900–2100',
      status: 'Oracle Lớp 1 (Sẽ đối chiếu toàn dải tại C03)'
    },
    {
      id: 'src-hko-calendar',
      title: 'Gregorian-Lunar Calendar Conversion Table (UTC+8)',
      publisher: 'Hong Kong Observatory (DATA.GOV.HK)',
      version: '1901–2100',
      status: 'Oracle Lớp 2 (Cross-check tại C03)'
    },
    {
      id: 'src-le-thanh-lan',
      title: 'Lịch hai mươi mốt thế kỷ (0001–2100)',
      publisher: 'PGS.TS. Lê Thành Lân',
      version: 'Ấn bản Việt Nam',
      status: 'Oracle Lớp 2/3 cho các mốc Tết & tháng lệch VN–TQ'
    },
    {
      id: 'src-vn-labor-code-2019',
      title: 'Bộ luật Lao động 2019 (Điều 112)',
      publisher: 'Quốc hội nước CHXHCN Việt Nam',
      version: '45/2019/QH14',
      status: 'Căn cứ pháp lý ngày nghỉ lễ chính thức'
    }
  ];

  function buildMonthCells(year, month, todaySolar, includeOverrides) {
    var firstDow = getWeekday(year, month, 1); // 1=Mon .. 7=Sun
    var leadDays = firstDow - 1;
    var daysInCur = daysInSolarMonth(year, month);
    // Fixed 6 weeks (42 cells) to match SCR-03 / SCR-04 specs
    var totalCells = 42;
    var cells = [];
    var firstJdn = solarToJdn({ year: year, month: month, day: 1 });
    var holidays = getSampleHolidaysForYear(year, includeOverrides);
    var minY = PROTOTYPE_META.supportedSolarRange.minSolarYear;
    var maxY = PROTOTYPE_META.supportedSolarRange.maxSolarYear;

    for (var i = 0; i < totalCells; i++) {
      var jdn = firstJdn - leadDays + i;
      var sDate = jdnToSolar(jdn);
      var iso = formatIso(sDate);
      var isCurrentMonth = sDate.year === year && sDate.month === month;
      var isBoundaryDisabled = sDate.year < minY || sDate.year > maxY;
      var dow = getWeekday(sDate.year, sDate.month, sDate.day);
      var isToday = compareSolarDates(sDate, todaySolar) === 0;
      var fixture = LUNAR_FIXTURES[iso] || null;

      // Also check adjacent year holidays if outside month
      var cellHolidays = [];
      if (!isBoundaryDisabled) {
        var yearHols = sDate.year === year ? holidays : getSampleHolidaysForYear(sDate.year, includeOverrides);
        for (var h = 0; h < yearHols.length; h++) {
          if (compareSolarDates(yearHols[h].solarDate, sDate) === 0) {
            cellHolidays.push(yearHols[h]);
          }
        }
      }

      cells.push({
        solar: sDate,
        iso: iso,
        weekday: dow,
        isCurrentMonth: isCurrentMonth,
        isBoundaryDisabled: isBoundaryDisabled,
        isToday: isToday,
        lunarFixture: fixture,
        holidays: cellHolidays,
        hasHoliday: cellHolidays.length > 0
      });
    }
    return {
      year: year,
      month: month,
      daysInMonth: daysInCur,
      cells: cells
    };
  }

  global.LichVietProtoData = {
    PROTOTYPE_META: PROTOTYPE_META,
    WEEKDAY_NAMES_VI: WEEKDAY_NAMES_VI,
    pad2: pad2,
    formatIso: formatIso,
    formatDisplayDate: formatDisplayDate,
    isSolarLeapYear: isSolarLeapYear,
    daysInSolarMonth: daysInSolarMonth,
    validateSolarDateParts: validateSolarDateParts,
    parseIsoDateStrict: parseIsoDateStrict,
    getWeekday: getWeekday,
    addSolarDays: addSolarDays,
    compareSolarDates: compareSolarDates,
    LUNAR_FIXTURES: LUNAR_FIXTURES,
    LUNAR_TO_SOLAR_FIXTURES: LUNAR_TO_SOLAR_FIXTURES,
    getSampleLunarMonthOptions: getSampleLunarMonthOptions,
    getSampleHolidaysForYear: getSampleHolidaysForYear,
    DEMO_13_HOUR_SEGMENTS: DEMO_13_HOUR_SEGMENTS,
    RULE_SOURCES: RULE_SOURCES,
    buildMonthCells: buildMonthCells
  };
})(window);
