import { FlatList, StyleSheet } from "react-native";

import { MemberResultCard } from "@/components/member-result-card";
import { ThemedText } from "@/components/themed-text";
import { Radii, Spacing } from "@/constants/theme";
import type { MemberSearchResult } from "@/services/members";

type SearchStatus = "idle" | "loading" | "succeeded" | "failed";

interface MemberResultsListProps {
    results: MemberSearchResult[];
    status: SearchStatus;
    error: string | null;
}

export function MemberResultsList({
    results,
    status,
    error,
}: MemberResultsListProps) {
    return (
        <FlatList
            contentContainerStyle={styles.content}
            contentInsetAdjustmentBehavior="automatic"
            data={results}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(member) => member.$id}
            ListEmptyComponent={
                status === "failed" ? (
                    <ThemedText selectable themeColor="textSecondary">
                        {error}
                    </ThemedText>
                ) : status === "succeeded" ? (
                    <ThemedText selectable themeColor="textSecondary">
                        Keine Mitglieder gefunden.
                    </ThemedText>
                ) : null
            }
            ListHeaderComponent={
                status === "succeeded" ? (
                    <ThemedText
                        selectable
                        style={styles.resultCount}
                        type="smallBold"
                    >
                        {results.length === 1
                            ? "1 Treffer"
                            : `${results.length} Treffer`}
                    </ThemedText>
                ) : null
            }
            renderItem={({ item }) => <MemberResultCard member={item} />}
            style={styles.list}
        />
    );
}

const styles = StyleSheet.create({
    list: {
        borderRadius: 16,
        overflow: "hidden",
    },
    content: {
        flexGrow: 1,
        gap: Spacing.two,
        paddingBottom: Spacing.four,
        borderRadius: Radii.four,

    },
    resultCount: {
        marginTop: Spacing.one,
        paddingBottom: Spacing.one,
        fontVariant: ["tabular-nums"],
    },
});
