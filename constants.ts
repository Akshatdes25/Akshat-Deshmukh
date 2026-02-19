
import { Language } from './types';

export const INDIAN_LANGUAGES: Language[] = [
  { code: 'auto', name: 'Detect Automatically', nativeName: 'Auto-identify' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'en-IN', name: 'English (Indian)', nativeName: 'English' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्' },
];

export const SUPPORTED_AUDIO_TYPES = [
  'audio/mpeg', 
  'audio/wav', 
  'audio/webm', 
  'audio/ogg', 
  'audio/x-m4a', 
  'audio/mp4', 
  'audio/aac',
  'audio/x-aac'
];
