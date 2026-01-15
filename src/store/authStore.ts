import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "admin" | "customer" | "inspector" | "support";
export type EmployeeStatus = "pending" | "active";

export type Profile = {
  userId: string;
  email: string;
  name: string | null;
  role: Role;
  employeeStatus: EmployeeStatus;
};

export type User = {
  id: string;
  email: string | null;
  name: string | null;
};

type AuthState = {
  user: User | null;
  profile: Profile | null;
  isChecking: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  setChecking: (value: boolean) => void;
  reset: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      profile: null,
      isChecking: true,
      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),
      setChecking: (value) => set({ isChecking: value }),
      reset: () => set({ user: null, profile: null, isChecking: false }),
    }),
    {
      name: "energylabel-auth",
      partialize: (s) => ({ user: s.user, profile: s.profile }),
      version: 1,
    }
  )
);
