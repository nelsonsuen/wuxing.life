declare module 'lunar-javascript' {
  export interface SolarInstance {
    toYmdHms(): string;
    getLunar(): LunarInstance;
  }

  export interface JieQiInstance {
    getName(): string;
    getSolar(): SolarInstance;
  }

  export interface EightCharInstance {
    setSect(sect: number): void;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
  }

  export interface LunarInstance {
    getEightChar(): EightCharInstance;
    getPrevJie(wholeDay?: boolean): JieQiInstance;
    getNextJie(wholeDay?: boolean): JieQiInstance;
    getPrevJieQi(wholeDay?: boolean): JieQiInstance;
    getNextJieQi(wholeDay?: boolean): JieQiInstance;
  }

  export const Solar: {
    fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number
    ): SolarInstance;
    fromDate(date: Date): SolarInstance;
  };
}
