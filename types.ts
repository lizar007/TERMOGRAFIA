
export enum Severity {
  LOW = 'Baixa',
  MEDIUM = 'Média',
  HIGH = 'Alta',
  CRITICAL = 'Crítica'
}

export interface Client {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
}

export interface Technician {
  id: string;
  name: string;
  role: string;
  email?: string;
  signature?: string | null; // Base64 signature
}

export interface InspectionItem {
  id: string;
  title: string;
  location: string;
  thermalImage: string | null; // Base64
  visualImage: string | null; // Base64
  description: string;
  possibleCause: string;
  recommendation: string;
  severity: Severity;
  
  // NBR 16818 / 16969 Technical Parameters
  temperatureMax: number;
  temperatureRef: number; // Reference point temperature
  deltaT: number;        // Max - Ref
  emissivity: number;
  reflectedTemp: number;
  distance: number;      // in meters
  ambientTemp: number;
  humidity: number;      // in %
  loadPercent?: number;  // Optional, for electrical systems NBR 15763
}

export interface Report {
  id: string;
  date: string;
  clientId: string; // Reference for rules and queries
  client: Client; // Snapshot for history
  technician: string; // Stored as name for historical immutability
  technicianSignature?: string | null;
  items: InspectionItem[];
  summary: string;
}

export interface CompanySettings {
  name: string;
  logo: string | null; // Base64
  address: string;
  phone: string;
  email: string;
  website: string;
  // Google Drive Settings
  googleDriveClientId?: string;
  googleDriveApiKey?: string;
  googleDriveAutoBackup?: boolean;
  // AI Settings
  geminiApiKey?: string;
  recaptchaSiteKey?: string;
}

// User Management Types
export type UserRole = 'ADMIN' | 'OPERATOR';

export interface User {
  id: string;
  username: string;
  password: string; // Stored as plain text in local storage for this demo architecture
  name: string;
  role: UserRole;
}

export type AppView = 'LOGIN' | 'DASHBOARD' | 'NEW_REPORT' | 'REPORT_VIEW' | 'CLIENTS' | 'TECHNICIANS' | 'HISTORY' | 'SETTINGS';
