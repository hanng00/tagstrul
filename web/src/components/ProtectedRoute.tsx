import { Navigate, Outlet, useLocation } from "react-router"
import { useAuth } from "@/lib/queries"
import { Loading } from "@/ds"

export function ProtectedRoute() {
  const { search } = useLocation()
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <Loading />
  if (!isAuthenticated) return <Navigate to={`/login${search}`} replace />
  return <Outlet />
}
