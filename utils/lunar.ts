
import { Star, StarType } from "../types";

// ================== CAN / CHI ==================
export const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
export const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

export const PALACE_NAMES = [
  "Mệnh", "Phụ Mẫu", "Phúc Đức", "Điền Trạch", "Quan Lộc", "Nô Bộc", 
  "Thiên Di", "Tật Ách", "Tài Bạch", "Tử Tức", "Phu Thê", "Huynh Đệ"
];

const TIMEZONE = 7;

// ================== CORE ASTRONOMY ==================

export const getJulianDay = (d: number, m: number, y: number): number => {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
};

const getSunLongitude = (jdn: number): number => {
  const T = (jdn - 2451545.0) / 36525.0;
  let L = 280.460 + 36000.771 * T;
  let M = 357.528 + 35999.050 * T;
  const lambda = L + 1.915 * Math.sin(M * Math.PI / 180) + 0.020 * Math.sin(2 * M * Math.PI / 180);
  return (lambda * Math.PI / 180) % (2 * Math.PI);
};

const getNewMoon = (k: number): number => {
  const T = k / 1236.85;
  const dr = Math.PI / 180;
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T * T - 0.000000155 * T * T * T;
  let M = 359.2242 + 29.10535608 * k - 0.0000333 * T * T - 0.00000347 * T * T * T;
  let Mprime = 306.0253 + 385.81691806 * k + 0.0107306 * T * T + 0.00001236 * T * T * T;
  let F = 21.2964 + 390.67050646 * k - 0.0016528 * T * T - 0.00000239 * T * T * T;
  let C = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * M * dr) - 0.4068 * Math.sin(Mprime * dr) + 0.0161 * Math.sin(2 * Mprime * dr) - 0.0004 * Math.sin(3 * Mprime * dr) + 0.0104 * Math.sin(2 * F * dr) - 0.0051 * Math.sin((M + Mprime) * dr) - 0.0074 * Math.sin((M - Mprime) * dr) + 0.0004 * Math.sin((2 * F + M) * dr) - 0.0004 * Math.sin((2 * F - M) * dr) - 0.0006 * Math.sin((2 * F + Mprime) * dr) + 0.0100 * Math.sin((2 * F - Mprime) * dr) + 0.0005 * Math.sin((2 * Mprime + M) * dr);
  return jd + C + TIMEZONE / 24;
};

const getSolarTerm = (jd: number): number => {
  const longitude = getSunLongitude(jd);
  return Math.floor(longitude / (Math.PI / 6));
};

// ================== LUNAR CALCULATION ==================

const getMonth11 = (y: number) => {
  const jdWinterSolstice = getJulianDay(21, 12, y);
  let kWS = Math.floor((jdWinterSolstice - 2415021.076998695) / 29.530588853);
  let nm = Math.floor(getNewMoon(kWS + 1) + 0.5);
  if (nm > jdWinterSolstice) nm = Math.floor(getNewMoon(kWS) + 0.5);
  return nm;
};

const getTetStart = (y: number) => {
  const a11_prev = getMonth11(y - 1);
  const b11_current = getMonth11(y);
  const k_a11 = Math.floor((a11_prev - 2415021.076998695) / 29.530588853 + 0.5);
  let leapMonthIdx = -1;
  if (b11_current - a11_prev > 365) {
    for (let i = 1; i <= 2; i++) {
      const m1 = Math.floor(getNewMoon(k_a11 + i) + 0.5);
      const m2 = Math.floor(getNewMoon(k_a11 + i + 1) + 0.5);
      if (getSolarTerm(m1) === getSolarTerm(m2)) {
        leapMonthIdx = i;
        break;
      }
    }
  }
  const off = (leapMonthIdx !== -1 && leapMonthIdx < 2) ? 3 : 2;
  return Math.floor(getNewMoon(k_a11 + off) + 0.5);
};

export const convertSolarToLunar = (dd: number, mm: number, yy: number): { day: number, month: number, year: number, isLeap: boolean } => {
  const dayNumber = getJulianDay(dd, mm, yy);
  let k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = Math.floor(getNewMoon(k + 1) + 0.5);
  if (monthStart > dayNumber) {
    monthStart = Math.floor(getNewMoon(k) + 0.5);
  } else {
    k++;
  }

  let a11 = getMonth11(yy - 1);
  let b11 = getMonth11(yy);
  
  if (monthStart >= b11) {
    a11 = b11;
    b11 = getMonth11(yy + 1);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.round((monthStart - a11) / 29.530588853);
  
  let lunarMonth = (diff + 11) % 12;
  if (lunarMonth === 0) lunarMonth = 12;

  let isLeap = false;
  let leapMonthIdx = -1;

  if (Math.round((b11 - a11) / 29.530588853) > 12) {
    const k_a11 = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    for (let i = 1; i <= 12; i++) {
      const m1 = Math.floor(getNewMoon(k_a11 + i) + 0.5);
      const m2 = Math.floor(getNewMoon(k_a11 + i + 1) + 0.5);
      if (getSolarTerm(m1) === getSolarTerm(m2)) {
        leapMonthIdx = i;
        break;
      }
    }
    
    if (leapMonthIdx !== -1) {
      if (diff > leapMonthIdx) {
        lunarMonth = (diff + 10) % 12;
        if (lunarMonth === 0) lunarMonth = 12;
      } else if (diff === leapMonthIdx) {
        isLeap = true;
        lunarMonth = (diff + 10) % 12;
        if (lunarMonth === 0) lunarMonth = 12;
      }
    }
  }

  // Determine Lunar Year correctly by finding Tet date of solar year 'yy'
  const tetCurrent = getTetStart(yy);
  let lunarYear = yy;
  if (dayNumber < tetCurrent) {
    lunarYear = yy - 1;
  }

  return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeap };
};

export const convertLunarToSolar = (d: number, m: number, y: number, isLeap: boolean = false): { day: number, month: number, year: number } => {
  const startJD = getJulianDay(1, 1, y);
  for (let i = -60; i < 450; i++) {
    const jd = startJD + i;
    const res = jdToDate(jd);
    const l = convertSolarToLunar(res.day, res.month, res.year);
    if (l.day === d && l.month === m && l.year === y && l.isLeap === isLeap) {
      return res;
    }
  }
  return { day: 1, month: 1, year: y }; 
};

const jdToDate = (jd: number): { day: number, month: number, year: number } => {
  let a = jd + 32044;
  let b = Math.floor((4 * a + 3) / 146097);
  let c = a - Math.floor((b * 146097) / 4);
  let d = Math.floor((4 * c + 3) / 1461);
  let e = c - Math.floor(1461 * d / 4);
  let m = Math.floor((5 * e + 2) / 153);
  let day = e - Math.floor((153 * m + 2) / 5) + 1;
  let month = m + 3 - 12 * Math.floor(m / 10);
  let year = b * 100 + d - 4800 + Math.floor(m / 10);
  return { day, month, year };
};

// ================== CAN CHI ==================

export const getCanChiYear = (year: number): string => {
  const can = CAN[(year + 6) % 10];
  const chi = CHI[(year + 8) % 12];
  return `${can} ${chi}`;
};

export const getCanChiMonth = (lunarMonth: number, lunarYear: number): string => {
  const yearCanIdx = (lunarYear + 6) % 10;
  const startCanIdx = (yearCanIdx * 2 + 2) % 10;
  const monthCanIdx = (startCanIdx + (lunarMonth - 1)) % 10;
  const monthChiIdx = (lunarMonth + 1) % 12; 
  return `${CAN[monthCanIdx]} ${CHI[monthChiIdx]}`;
};

export const getCanChiDay = (d: number, m: number, y: number): string => {
  const jd = getJulianDay(d, m, y);
  const canIdx = (jd + 9) % 10;
  const chiIdx = (jd + 1) % 12;
  return `${CAN[canIdx]} ${CHI[chiIdx]}`;
};

export const getHourCanChi = (hour: number, dayCan: string): string => {
  const chiIdx = Math.floor((hour + 1) / 2) % 12;
  const dayCanIdx = CAN.indexOf(dayCan.split(' ')[0]);
  const startCanIdx = (dayCanIdx * 2) % 10;
  const hourCanIdx = (startCanIdx + chiIdx) % 10;
  return `${CAN[hourCanIdx]} ${CHI[chiIdx]}`;
};

// ================== ELEMENTS ==================

export const getElementByYear = (year: number): string => {
  const napAm: Record<string, string> = {
    "Giáp Tý": "Hải Trung Kim", "Ất Sửu": "Hải Trung Kim", "Bính Dần": "Lô Trung Hỏa", "Đinh Mão": "Lô Trung Hỏa", "Mậu Thìn": "Đại Lâm Mộc", "Kỷ Tỵ": "Đại Lâm Mộc", "Canh Ngọ": "Lộ Bàng Thổ", "Tân Mùi": "Lộ Bàng Thổ", "Nhâm Thân": "Kiếm Phong Kim", "Quý Dậu": "Kiếm Phong Kim", "Giáp Tuất": "Sơn Đầu Hỏa", "Ất Hợi": "Sơn Đầu Hỏa", "Bính Tý": "Giản Hạ Thủy", "Đinh Sửu": "Giản Hạ Thủy", "Mậu Dần": "Thành Đầu Thổ", "Kỷ Mão": "Thành Đầu Thổ", "Canh Thìn": "Bạch Lạp Kim", "Tân Tỵ": "Bạch Lạp Kim", "Nhâm Ngọ": "Dương Liễu Mộc", "Quý Mùi": "Dương Liễu Mộc", "Giáp Thân": "Tuyền Trung Thủy", "Ất Dậu": "Tuyền Trung Thủy", "Bính Tuất": "Ốc Thượng Thổ", "Đinh Hợi": "Ố Thượng Thổ", "Mậu Tý": "Thích Lịch Hỏa", "Kỷ Sửu": "Thích Lịch Hỏa", "Canh Dần": "Tùng Bách Mộc", "Tân Mão": "Tùng Bách Mộc", "Nhâm Thìn": "Trường Lưu Thủy", "Quý Tỵ": "Trường Lưu Thủy", "Giáp Ngọ": "Sa Trung Kim", "Ất Mùi": "Sa Trung Kim", "Bính Thân": "Sơn Hạ Hỏa", "Đinh Dậu": "Sơn Hạ Hỏa", "Mậu Tuất": "Bình Địa Mộc", "Kỷ Hợi": "Bình Địa Mộc", "Canh Tý": "Bích Thượng Thổ", "Tân Sửu": "Bích Thượng Thổ", "Nhâm Dần": "Kim Bạch Kim", "Quý Mão": "Kim Bạch Kim", "Giáp Thìn": "Phú Đăng Hỏa", "Ất Tỵ": "Phú Đăng Hỏa", "Bính Ngọ": "Thiên Hà Thủy", "Đinh Mùi": "Thiên Hà Thủy", "Mậu Thân": "Đại Trạch Thổ", "Kỷ Dậu": "Đại Trạch Thổ", "Canh Tuất": "Thoa Xuyến Kim", "Tân Hợi": "Thoa Xuyến Kim", "Nhâm Tý": "Tang Đố Mộc", "Quý Sửu": "Tang Đố Mộc", "Giáp Dần": "Đại Khê Thủy", "Ất Mão": "Đại Khê Thủy", "Bính Thìn": "Sa Trung Thổ", "Đinh Tỵ": "Sa Trung Thổ", "Mậu Ngọ": "Thiên Thượng Hỏa", "Kỷ Mùi": "Thiên Thượng Hỏa", "Canh Thân": "Thạch Lựu Mộc", "Tân Dậu": "Thạch Lựu Mộc", "Nhâm Tuất": "Đại Hải Thủy", "Quý Hợi": "Đại Hải Thủy"
  };
  return napAm[getCanChiYear(year)] || "Bản mệnh";
};

// ================== PALACES ==================

export const calculatePalacePositions = (month: number, hour: number) => {
  const hourIdx = Math.floor((hour + 1) / 2) % 12;
  let menhIdx = (2 + (month - 1) - hourIdx) % 12;
  if (menhIdx < 0) menhIdx += 12;
  const positions: Record<string, string> = {};
  PALACE_NAMES.forEach((name, i) => {
    let posIdx = (menhIdx - i) % 12;
    if (posIdx < 0) posIdx += 12;
    positions[CHI[posIdx]] = name;
  });
  return positions;
};

export const generateStarsForPalace = (palaceBranch: string, birthHour: number, palaceName: string): Star[] => {
  const stars: Star[] = [];
  const branchIdx = CHI.indexOf(palaceBranch);
  const seed = (branchIdx + birthHour + palaceName.length) % 12;
  const mainStarsPool = ["Tử Vi", "Thiên Phủ", "Vũ Khúc", "Thái Dương", "Thái Âm", "Thiên Lương", "Thất Sát", "Phá Quân", "Tham Lang", "Cự Môn", "Liêm Trinh", "Thiên Cơ"];
  const goodStarsPool = ["Thiên Khôi", "Thiên Việt", "Tả Phụ", "Hữu Bật", "Văn Xương", "Văn Khúc", "Lộc Tồn", "Hóa Khoa", "Hóa Quyền", "Hóa Lộc"];
  const badStarsPool = ["Địa Không", "Địa Kiếp", "Kình Dương", "Đà La", "Hỏa Tinh", "Linh Tinh", "Hóa Kỵ", "Kiếp Sát"];
  if (palaceName === "Mệnh") {
    stars.push({ name: mainStarsPool[seed % mainStarsPool.length], type: StarType.MAIN, element: "Thổ" });
    stars.push({ name: goodStarsPool[seed % goodStarsPool.length], type: StarType.GOOD, element: "Thủy" });
  } else {
    if (seed % 3 === 0) stars.push({ name: mainStarsPool[seed % mainStarsPool.length], type: StarType.MAIN, element: "Thổ" });
    if (seed % 2 === 0) stars.push({ name: goodStarsPool[seed % goodStarsPool.length], type: StarType.GOOD, element: "Thủy" });
    if (seed % 5 === 0) stars.push({ name: badStarsPool[seed % badStarsPool.length], type: StarType.BAD, element: "Hỏa" });
  }
  return stars;
};

export const getZodiacSign = (day: number, month: number) => {
  const signs = ["Ma Kết", "Bảo Bình", "Song Ngư", "Bạch Dương", "Kim Ngưu", "Song Tử", "Cự Giải", "Sư Tử", "Xử Nữ", "Thiên Bình", "Thiên Yết", "Nhân Mã"];
  const lastDays = [19, 18, 20, 19, 20, 20, 22, 22, 22, 22, 21, 21];
  return day > lastDays[month - 1] ? signs[month % 12] : signs[month - 1];
};

export const getDaysInMonth = (month: number, year: number) => new Date(year, month, 0).getDate();
export const getStartDayOfMonth = (month: number, year: number) => new Date(year, month - 1, 1).getDay();
