
export enum Gender {
  MALE = 'Nam',
  FEMALE = 'Nữ'
}

export enum StarType {
  MAIN = 'CHINH_TINH',
  GOOD = 'CAT_TINH',
  BAD = 'SUNG_TINH'
}

export enum AppTheme {
  GEMINI = 'gemini',
  MYSTIC = 'mystic',
  GOLDEN = 'golden',
  CRIMSON = 'crimson',
  CELESTIAL = 'celestial'
}

export interface Star {
  name: string;
  type: StarType;
  element: string;
}

export interface BirthData {
  name: string;
  day: number;
  month: number;
  year: number;
  hour: number;
  minute: number;
  gender: Gender;
}

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  isLeap: boolean;
  canChiDay: string;
  canChiMonth: string;
  canChiYear: string;
  canChiHour: string;
}
