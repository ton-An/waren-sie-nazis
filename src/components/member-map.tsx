import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { MemberSearchResult } from "@/services/members";

export interface MemberMapProps {
    results: MemberSearchResult[];
}

export function MemberMap({ results: _results }: MemberMapProps) {
    return (
        <View style={styles.fallback}>
            <ThemedText selectable themeColor="textSecondary">
                Die Karte ist zunächst für die Webversion verfügbar.
            </ThemedText>
        </View>
    );
}

const styles = StyleSheet.create({
    fallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
});
