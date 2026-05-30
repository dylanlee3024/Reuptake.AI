import { create } from "zustand";

export interface User {
  id: string;
  email: string;
  displayName: string;
  initials: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => void;
  updateProfile: (updates: Partial<Pick<User, "displayName">>) => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,

  signIn: async (email, _password) => {
    // Mock sign-in — accepts any credentials
    await new Promise((r) => setTimeout(r, 800));
    const name = email.split("@")[0].replace(/[._]/g, " ");
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);
    set({
      user: {
        id: crypto.randomUUID(),
        email,
        displayName,
        initials: getInitials(displayName),
      },
      isAuthenticated: true,
    });
  },

  signUp: async (email, _password, displayName) => {
    await new Promise((r) => setTimeout(r, 800));
    set({
      user: {
        id: crypto.randomUUID(),
        email,
        displayName,
        initials: getInitials(displayName),
      },
      isAuthenticated: true,
    });
  },

  signOut: () => set({ user: null, isAuthenticated: false }),

  updateProfile: (updates) =>
    set((state) => {
      if (!state.user) return state;
      const newName = updates.displayName ?? state.user.displayName;
      return {
        user: {
          ...state.user,
          ...updates,
          displayName: newName,
          initials: getInitials(newName),
        },
      };
    }),
}));
