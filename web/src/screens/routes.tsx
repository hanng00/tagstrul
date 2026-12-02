import { Navigate, Route, Routes } from "react-router"
import { AppLayout } from "@/components/AppLayout"
import { ClaimScreen } from "./ClaimScreen"
import { DinaTagScreen } from "./DinaTagScreen"
import { HomeScreen } from "./HomeScreen"
import { PengarScreen } from "./PengarScreen"
import { ProfileScreen } from "./ProfileScreen"
import { ResorScreen } from "./ResorScreen"
import { RoutesScreen } from "./RoutesScreen"
import { TipsaScreen } from "./TipsaScreen"

/** Everything below /app: the tab bar around every screen. Mounted at /app/*. */
export default function AppSection() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {appScreens()}
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
    </Routes>
  )
}

/**
 * Every screen below /app. Each tab has its own stack:
 * Hem's holds claim, pengar, tag, tag/:routeId and tipsa; Pendlingar's routes/:routeId;
 * Profil's profile/tipsa.
 */
function appScreens() {
  return [
    <Route key="home" index element={<HomeScreen />} />,
    <Route key="claim" path="claim/:delayId" element={<ClaimScreen />} />,
    <Route key="claim-all" path="claim-all" element={<ClaimScreen all />} />,
    <Route key="pengar" path="pengar" element={<PengarScreen />} />,
    <Route key="tag" path="tag" element={<DinaTagScreen />} />,
    <Route key="tag-route" path="tag/:routeId" element={<ResorScreen parent="Dina tåg" />} />,
    <Route key="tipsa" path="tipsa" element={<TipsaScreen parent="Hem" />} />,
    <Route key="routes" path="routes" element={<RoutesScreen />} />,
    <Route key="routes-route" path="routes/:routeId" element={<ResorScreen parent="Pendlingar" />} />,
    <Route key="profile" path="profile" element={<ProfileScreen />} />,
    <Route key="profile-tipsa" path="profile/tipsa" element={<TipsaScreen parent="Profil" />} />,
  ]
}
