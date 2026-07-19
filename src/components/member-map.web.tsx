import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { LatLngExpression } from "leaflet";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { MemberMapProps } from "@/components/member-map";
import { useTheme } from "@/hooks/use-theme";

type ReactLeafletModule = typeof import("react-leaflet");

interface MapPoint {
    id: string;
    memberName: string;
    locationName: string;
    position: [number, number];
}

const germanyCenter: LatLngExpression = [51.1657, 10.4515];
const mapStyle: CSSProperties = { width: "100%", height: "100%" };

function FitMapToPoints({
    points,
    useMap,
}: {
    points: MapPoint[];
    useMap: ReactLeafletModule["useMap"];
}) {
    const map = useMap();

    useEffect(() => {
        if (points.length === 0) {
            map.setView(germanyCenter, 6);
            return;
        }

        map.fitBounds(
            points.map(({ position }) => position),
            { padding: [40, 40], maxZoom: 10 },
        );
    }, [map, points]);

    return null;
}

function LoadedMap({
    leaflet,
    points,
}: {
    leaflet: ReactLeafletModule;
    points: MapPoint[];
}) {
    const { CircleMarker, MapContainer, Popup, TileLayer, useMap } = leaflet;
    const theme = useTheme();

    return (
        <MapContainer center={germanyCenter} style={mapStyle} zoom={6}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitMapToPoints points={points} useMap={useMap} />
            {points.map((point) => (
                <CircleMarker
                    center={point.position}
                    key={point.id}
                    pathOptions={{
                        color: theme.mapMarkerBorder,
                        fillColor: theme.mapMarker,
                        fillOpacity: 0.88,
                    }}
                    radius={8}
                >
                    <Popup>
                        <strong>{point.memberName}</strong>
                        <br />
                        {point.locationName}
                    </Popup>
                </CircleMarker>
            ))}
        </MapContainer>
    );
}

export function MemberMap({ results }: MemberMapProps) {
    const [leaflet, setLeaflet] = useState<ReactLeafletModule | null>(null);

    useEffect(() => {
        let isMounted = true;

        void import("react-leaflet").then((module) => {
            if (isMounted) {
                setLeaflet(module);
            }
        });

        return () => {
            isMounted = false;
        };
    }, []);

    const points = useMemo<MapPoint[]>(
        () =>
            results.flatMap((member) => {
                const name = [member.first_names, member.last_name]
                    .filter(Boolean)
                    .join(" ");

                return member.locations.map((location) => ({
                    id: `${member.$id}-${location.kind}-${location.id}`,
                    memberName: name || "Unbekannter Name",
                    locationName: location.name,
                    position: [
                        location.coordinates[1],
                        location.coordinates[0],
                    ],
                }));
            }),
        [results],
    );

    if (!leaflet) {
        return (
            <View style={styles.loading}>
                <ThemedText themeColor="textSecondary">
                    Karte wird geladen …
                </ThemedText>
            </View>
        );
    }

    return <LoadedMap leaflet={leaflet} points={points} />;
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
});
