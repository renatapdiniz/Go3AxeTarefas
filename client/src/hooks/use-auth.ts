import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const isAuthenticated = !!user && !error;
  const isApproved = user?.status === "approved";
  const isPending = user?.status === "pending_approval";
  const isRejected = user?.status === "rejected";
  const isAdmin = user?.role === "admin" && isApproved;

  return {
    user,
    isLoading,
    isAuthenticated,
    isApproved,
    isPending,
    isRejected,
    isAdmin,
    userId: user?.id,
  };
}
