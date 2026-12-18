export type GenderOption = 'MALE' | 'FEMALE' | 'OTHER';
export type AddressType = 'SHIPPING' | 'BILLING';
export type ConsentChannel = 'SMS' | 'EMAIL' | 'WHATSAPP';
export type ConsentPurpose = 'MARKETING' | 'RECOVERY' | 'ANALYTICS';

export interface CustomerProfileDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  dateOfBirth: string | null;
  gender: GenderOption | null;
  loyaltyPoints: number;
  totalSpent: string;
  ordersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressDto {
  id: string;
  userId: string;
  type: AddressType;
  isDefault: boolean;
  fullName: string;
  phone: string;
  alternativePhone: string | null;
  addressLine: string;
  district: string;
  city: string;
  area: string | null;
  postalCode: string | null;
  landmark: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ConsentPreferenceDto {
  channel: ConsentChannel;
  purpose: ConsentPurpose;
  isGranted: boolean;
}
