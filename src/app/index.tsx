import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import { SearchBar } from "@/components/search-bar";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { useAppDispatch } from "@/store/hooks";
import { searchMembers } from "@/store/search-slice";

export default function HomeScreen() {
    const dispatch = useAppDispatch();
    const [query, setQuery] = useState("");

    function handleSearch() {
        const searchTerm = query.trim();

        if (searchTerm.length < 3) {
            return;
        }

        void dispatch(searchMembers(searchTerm));
        router.push({ pathname: "/results", params: { query: searchTerm } });
    }

    return (
        <ThemedView style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.heroSection}>
                    <ThemedText type="largeTitle" style={styles.title}>
                        Waren sie Nazis?
                    </ThemedText>
                    <SearchBar
                        onChangeText={setQuery}
                        onSubmit={handleSearch}
                        style={styles.searchBar}
                        value={query}
                    />
                </View>
            </SafeAreaView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        flexDirection: "row",
    },
    safeArea: {
        flex: 1,
        paddingHorizontal: Spacing.four,
        alignItems: "center",
        gap: Spacing.three,
        paddingBottom: BottomTabInset + Spacing.three,
        maxWidth: MaxContentWidth,
    },
    heroSection: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: Spacing.five,
    },
    title: {
        textAlign: "center",
    },
    searchBar: {
        width: "100%",
        maxWidth: 550,
    },
});
