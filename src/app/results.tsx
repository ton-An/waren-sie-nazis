import { useEffect, useState } from "react";
import {
    StyleSheet,
    useWindowDimensions,
    View,
} from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";

import { MemberMap } from "@/components/member-map";
import { MemberResultsList } from "@/components/member-results-list";
import { SearchBar } from "@/components/search-bar";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { searchMembers } from "@/store/search-slice";

export default function ResultsScreen() {
    const theme = useTheme();
    const dispatch = useAppDispatch();
    const { width } = useWindowDimensions();
    const { query: routeQuery } = useLocalSearchParams<{ query?: string }>();
    const search = useAppSelector((state) => state.search);
    const normalizedRouteQuery = routeQuery?.trim() ?? "";
    const [input, setInput] = useState(normalizedRouteQuery || search.query);
    const isWide = width >= 900;

    useEffect(() => {
        if (normalizedRouteQuery.length < 3) {
            return;
        }

        setInput(normalizedRouteQuery);

        if (
            search.query !== normalizedRouteQuery ||
            search.status === "idle"
        ) {
            void dispatch(searchMembers(normalizedRouteQuery));
        }
    }, [dispatch, normalizedRouteQuery, search.query, search.status]);

    function handleSearch() {
        const nextQuery = input.trim();

        if (nextQuery.length < 3 || search.status === "loading") {
            return;
        }

        router.setParams({ query: nextQuery });
        void dispatch(searchMembers(nextQuery));
    }

    return (
        <ThemedView
            style={[
                styles.page,
                { flexDirection: isWide ? "row" : "column" },
            ]}
        >
            <Stack.Screen options={{ title: "Suchergebnisse" }} />

            <View
                style={[
                    styles.mapPane,
                    isWide ? styles.mapPaneWide : styles.mapPaneNarrow,
                ]}
            >
                <MemberMap results={search.results} />
            </View>

            <View
                style={[
                    styles.resultsPane,
                    {
                        backgroundColor: theme.background,
                        borderColor: theme.backgroundSelected,
                    },
                    isWide ? styles.resultsPaneWide : styles.resultsPaneNarrow,
                ]}
            >
                <SearchBar
                    loading={search.status === "loading"}
                    onChangeText={setInput}
                    onSubmit={handleSearch}
                    value={input}
                />

                <MemberResultsList
                    error={search.error}
                    results={search.results}
                    status={search.status}
                />
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    mapPane: {
        overflow: "hidden",
    },
    mapPaneWide: {
        flex: 1.2,
    },
    mapPaneNarrow: {
        height: 320,
    },
    resultsPane: {
        padding: Spacing.four,
        gap: Spacing.three,
    },
    resultsPaneWide: {
        flex: 0.8,
        minWidth: 380,
        borderLeftWidth: 1,
    },
    resultsPaneNarrow: {
        flex: 1,
        borderTopWidth: 1,
    },
});
