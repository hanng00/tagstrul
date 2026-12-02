import type { ReactNode } from "react"
import { ClaimScreen } from "./screens/ClaimScreen"
import { DinaTagScreen } from "./screens/DinaTagScreen"
import { HomeScreen } from "./screens/HomeScreen"
import { PengarScreen } from "./screens/PengarScreen"
import { ProfileScreen } from "./screens/ProfileScreen"
import { ResorScreen } from "./screens/ResorScreen"
import { RoutesScreen } from "./screens/RoutesScreen"
import { TipsaScreen } from "./screens/TipsaScreen"

/**
 * Every prototype screen, keyed by its path below /app. Hem's stack: claim, pengar, tag,
 * tipsa, tag/:routeId. Pendlingar's: routes/:routeId. Profil's: profile/tipsa.
 */
export function prototypeScreens(extra: Record<string, ReactNode> = {}): Record<string, ReactNode> {
  return {
    "": <HomeScreen />,
    "claim/:delayId": <ClaimScreen />,
    "claim-all": <ClaimScreen all />,
    pengar: <PengarScreen />,
    tag: <DinaTagScreen />,
    "tag/:routeId": <ResorScreen parent="Dina tåg" />,
    tipsa: <TipsaScreen parent="Hem" />,
    routes: <RoutesScreen />,
    "routes/:routeId": <ResorScreen parent="Pendlingar" />,
    profile: <ProfileScreen />,
    "profile/tipsa": <TipsaScreen parent="Profil" />,
    ...extra,
  }
}
