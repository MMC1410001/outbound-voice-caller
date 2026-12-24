import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Recipient } from '@/types/batch';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// API configuration
const API_BASE_URL = (import.meta as any).env?.VITE_AGENT_API_BASE_URL ?? 'http://localhost:8000';

// API utility functions
export const api = {
  async updateRecipients(recipients: Recipient[]): Promise<{ success: boolean; recipients?: Recipient[]; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/update-recipients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recipients }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data?.error || `Update failed (${response.status})`
        };
      }

      return {
        success: true,
        recipients: data.recipients
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  }
};
