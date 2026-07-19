import * as Device from "expo-device";
import {
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, MaxContentWidth, Spacing } from "@/constants/theme";
import { VectorIcon } from "expo-router";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useTheme } from "@/hooks/use-theme";

export default function HomeScreen() {
    const theme = useTheme();

    return (
        <ThemedView style={styles.container}>
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.heroSection}>
                    <ThemedText type="largeTitle" style={styles.title}>
                        Waren sie Nazis?
                    </ThemedText>
                    <View
                        style={[
                            { backgroundColor: theme.backgroundElement },
                            styles.searchBarContainer,
                        ]}
                    >
                        <TextInput style={[{outlineColor: theme.backgroundSelected}, styles.searchBar]}></TextInput>
                        <Pressable style={[{outlineColor: theme.backgroundSelected}, styles.searchPressable]} onPress={() => {}} >
                            <Ionicons
                                name="search"
                                style={styles.searchBarIcon}
                            />
                        </Pressable>
                    </View>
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
    searchBarContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 20,
    },
    searchPressable: {
        borderRadius: 20,
    },
    searchBarIcon: {
        fontSize: 18,
        padding: Spacing.three,
        borderRadius: 20,
    },
    searchBar: {
        minWidth: 500,
        minHeight: 50,
        paddingHorizontal: Spacing.three,
        fontSize: 16,
        borderRadius: 20,
    },
});
