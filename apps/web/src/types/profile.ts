export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  avatarUrl?: string;
  address: UserAddress;
}

export interface UserAddress {
  id: string;
  title: string;
  isDefault: boolean;
  addressLine: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  tag?: "hostel" | "home" | "work" | "other";
}
