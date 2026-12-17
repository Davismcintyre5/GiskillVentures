export const CAREER_COUNTRY_OPTIONS = [
  { value: 'Kenya', label: 'Kenya' },
  { value: 'Uganda', label: 'Uganda' },
  { value: 'Tanzania', label: 'Tanzania' },
  { value: 'Rwanda', label: 'Rwanda' },
  { value: 'Ethiopia', label: 'Ethiopia' },
  { value: 'Somalia', label: 'Somalia' },
  { value: 'South Sudan', label: 'South Sudan' },
  { value: 'Burundi', label: 'Burundi' },
  { value: 'Democratic Republic of the Congo', label: 'Democratic Republic of the Congo' },
  { value: 'Nigeria', label: 'Nigeria' },
  { value: 'Ghana', label: 'Ghana' },
  { value: 'South Africa', label: 'South Africa' },
  { value: 'United States', label: 'United States' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Canada', label: 'Canada' },
  { value: 'India', label: 'India' },
  { value: 'Australia', label: 'Australia' },
  { value: 'Germany', label: 'Germany' },
  { value: 'France', label: 'France' },
  { value: 'United Arab Emirates', label: 'United Arab Emirates' },
  { value: 'Saudi Arabia', label: 'Saudi Arabia' },
  { value: 'Other', label: 'Other country' },
];

export const isCareerCountryOption = (country: string) =>
  CAREER_COUNTRY_OPTIONS.some((option) => option.value === country && option.value !== 'Other');
