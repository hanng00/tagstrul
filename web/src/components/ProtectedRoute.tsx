import { Navigate, Outlet } from "react-router"
import { LOGIN } from "@/lib/old-links"
import { useAuth } from "@/lib/use-auth"
import { Loading } from "@/components/Message"

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <Loading />
  if (!isAuthenticated) return <Navigate to={LOGIN} replace />
  return <Outlet />
}
