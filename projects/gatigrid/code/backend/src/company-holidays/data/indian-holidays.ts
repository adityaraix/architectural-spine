export interface HolidayData {
  name: string;
  date: string; // ISO date format (YYYY-MM-DD)
}

export interface YearlyHolidays {
  year: number;
  holidays: HolidayData[];
}

// Indian holidays for multiple years
export const INDIAN_HOLIDAYS: YearlyHolidays[] = [
  {
    year: 2026,
    holidays: [
      // National Holidays
      { name: 'New Year\'s Day', date: '2026-01-01' },
      { name: 'Republic Day', date: '2026-01-26' },
      { name: 'Independence Day', date: '2026-08-15' },
      { name: 'Gandhi Jayanti', date: '2026-10-02' },
      
      // Hindu Festivals
      { name: 'Makar Sankranti', date: '2026-01-14' },
      { name: 'Maha Shivratri', date: '2026-02-17' },
      { name: 'Holi', date: '2026-03-13' },
      { name: 'Ram Navami', date: '2026-04-02' },
      { name: 'Krishna Janmashtami', date: '2026-08-22' },
      { name: 'Ganesh Chaturthi', date: '2026-08-29' },
      { name: 'Dussehra', date: '2026-10-12' },
      { name: 'Karva Chauth', date: '2026-10-30' },
      { name: 'Diwali', date: '2026-11-01' },
      { name: 'Bhai Dooj', date: '2026-11-03' },
      
      // Islamic Festivals (approximate dates)
      { name: 'Eid ul-Fitr', date: '2026-03-31' },
      { name: 'Eid ul-Adha', date: '2026-06-07' },
      { name: 'Muharram', date: '2026-07-18' },
      { name: 'Milad un-Nabi', date: '2026-09-27' },
      
      // Christian Festivals
      { name: 'Good Friday', date: '2026-04-03' },
      { name: 'Easter Sunday', date: '2026-04-05' },
      { name: 'Christmas Day', date: '2026-12-25' },
      
      // Sikh Festivals
      { name: 'Guru Nanak Jayanti', date: '2026-11-16' },
      { name: 'Guru Gobind Singh Jayanti', date: '2026-01-09' },
      
      // Regional Festivals
      { name: 'Pongal', date: '2026-01-15' },
      { name: 'Onam', date: '2026-09-07' },
      { name: 'Durga Puja', date: '2026-10-07' },
    ]
  },
  {
    year: 2027,
    holidays: [
      // National Holidays
      { name: 'New Year\'s Day', date: '2027-01-01' },
      { name: 'Republic Day', date: '2027-01-26' },
      { name: 'Independence Day', date: '2027-08-15' },
      { name: 'Gandhi Jayanti', date: '2027-10-02' },
      
      // Hindu Festivals (approximate dates for 2027)
      { name: 'Makar Sankranti', date: '2027-01-14' },
      { name: 'Maha Shivratri', date: '2027-03-09' },
      { name: 'Holi', date: '2027-03-25' },
      { name: 'Ram Navami', date: '2027-04-21' },
      { name: 'Krishna Janmashtami', date: '2027-09-11' },
      { name: 'Ganesh Chaturthi', date: '2027-09-18' },
      { name: 'Dussehra', date: '2027-10-02' },
      { name: 'Karva Chauth', date: '2027-11-18' },
      { name: 'Diwali', date: '2027-11-21' },
      { name: 'Bhai Dooj', date: '2027-11-23' },
      
      // Islamic Festivals (approximate dates)
      { name: 'Eid ul-Fitr', date: '2027-03-20' },
      { name: 'Eid ul-Adha', date: '2027-05-27' },
      { name: 'Muharram', date: '2027-07-07' },
      { name: 'Milad un-Nabi', date: '2027-09-16' },
      
      // Christian Festivals
      { name: 'Good Friday', date: '2027-03-26' },
      { name: 'Easter Sunday', date: '2027-03-28' },
      { name: 'Christmas Day', date: '2027-12-25' },
      
      // Sikh Festivals
      { name: 'Guru Nanak Jayanti', date: '2027-11-05' },
      { name: 'Guru Gobind Singh Jayanti', date: '2027-01-09' },
      
      // Regional Festivals
      { name: 'Pongal', date: '2027-01-15' },
      { name: 'Onam', date: '2027-08-27' },
      { name: 'Durga Puja', date: '2027-09-26' },
    ]
  }
];

// Helper function to get holidays for a specific year
export function getHolidaysForYear(year: number): HolidayData[] {
  const yearData = INDIAN_HOLIDAYS.find(y => y.year === year);
  return yearData ? yearData.holidays : [];
}

// Helper function to get all available years
export function getAvailableYears(): number[] {
  return INDIAN_HOLIDAYS.map(y => y.year).sort();
}