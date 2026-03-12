export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  createdAt: Date;
}

export interface Property {
  id: string;
  userId: string;
  address: string;
  propertyType: 'apartment' | 'villa' | 'officetel' | 'house';
  contractType: 'jeonse' | 'monthly' | 'purchase';
  deposit?: number;
  monthlyRent?: number;
  nickname?: string;
  createdAt: Date;
}

export interface DocumentFile {
  id: string;
  propertyId: string;
  fileKey: string;
  fileName: string;
  fileType: 'registry' | 'contract' | 'land';
  uploadedAt: Date;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  lastMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface URLResource {
  id: string;
  userId: string;
  url: string;
  title: string;
  description?: string;
  category?: string;
  savedAt: Date;
}
