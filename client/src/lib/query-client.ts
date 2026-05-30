import { QueryClient } from '@tanstack/react-query';

// Single TanStack Query client for the app. Holds the server-state cache shared
// by every useQuery/useMutation. Created once here so it survives re-renders and
// can be imported by tests; mounted via QueryClientProvider in main.tsx.
export const queryClient = new QueryClient();
