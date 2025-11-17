import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  const isAdmin = user?.role === "admin";

  return {
    user,
    isLoading,
    isAdmin,
    userId: user?.id,
  };
}
