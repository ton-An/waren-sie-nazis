import { Lucide } from "@react-native-vector-icons/lucide";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    TextInput,
    type StyleProp,
    type TextStyle,
    View,
    type ViewStyle,
} from "react-native";

import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

interface SearchBarProps {
    value: string;
    onChangeText: (value: string) => void;
    onSubmit: () => void;
    accessibilityLabel?: string;
    disabled?: boolean;
    loading?: boolean;
    minimumQueryLength?: number;
    style?: StyleProp<ViewStyle>;
    inputStyle?: StyleProp<TextStyle>;
}

export function SearchBar({
    value,
    onChangeText,
    onSubmit,
    accessibilityLabel = "Mitglieder nach Namen suchen",
    disabled = false,
    loading = false,
    minimumQueryLength = 3,
    style,
    inputStyle,
}: SearchBarProps) {
    const theme = useTheme();
    const isDisabled =
        disabled || loading || value.trim().length < minimumQueryLength;

    return (
        <View
            style={[
                styles.container,
                { backgroundColor: theme.backgroundElement },
                style,
            ]}
        >
            <TextInput
                accessibilityLabel={accessibilityLabel}
                autoCapitalize="words"
                autoCorrect={false}
                onChangeText={onChangeText}
                onSubmitEditing={onSubmit}
                returnKeyType="search"
                style={[
                    styles.input,
                    {
                        color: theme.text,
                        outlineColor: theme.backgroundSelected,
                    },
                    inputStyle,
                ]}
                value={value}
            />
            <Pressable
                accessibilityLabel="Suchen"
                accessibilityRole="button"
                accessibilityState={{ busy: loading, disabled: isDisabled }}
                disabled={isDisabled}
                onPress={onSubmit}
                style={styles.button}
            >
                {loading ? (
                    <ActivityIndicator color={theme.text} size="small" />
                ) : (
                    <Lucide
                        color={theme.text}
                        name="search"
                        size={18}
                    />
                )}
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        minHeight: 50,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 20,
        overflow: "hidden",
    },
    input: {
        flex: 1,
        minWidth: 0,
        minHeight: 50,
        paddingHorizontal: Spacing.three,
        fontSize: 16,
        borderRadius: 20,
    },
    button: {
        minWidth: 50,
        minHeight: 50,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 20,
    },
});
