import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'instructor' | 'student';
  photo?: string;
}

export interface Community {
  id: number;
  name: string;
  description: string;
  photo?: string;
  invite_code: string;
  instructor_id: number;
  member_count?: number;
}

export interface LoyaltyCard {
  id: number;
  community_id: number;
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
  id: number;
  user_id: number;
  card_id: number;
  reward_type: string;
  qr_token: string;
  status: 'available' | 'redeemed';
  redeemed_at?: string;
  created_at: string;
  card_title: string;
  community_name: string;
}
