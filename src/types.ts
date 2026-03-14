import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'instructor' | 'student';
  photo?: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  photo?: string;
  invite_code: string;
  instructor_id: string;
  member_count?: number;
}

export interface LoyaltyCard {
  id: string;
  community_id: string;
  title: string;
  total_stamps: number;
  reward: string;
  color: string;
  icon: string;
  stamps_collected?: number;
  completed?: boolean;
  community_name?: string;
}

export interface Reward {
  id: string;
  user_id: string;
  card_id: string;
  reward_type: string;
  qr_token: string;
  status: 'available' | 'redeemed';
  redeemed_at?: string;
  created_at: string;
  card_title: string;
  community_name: string;
}
