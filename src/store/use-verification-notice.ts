import { create } from "zustand";

export const useVerificationNotice = create<{ sent: boolean }>(() => ({ sent: false }));
