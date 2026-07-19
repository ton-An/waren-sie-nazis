import { useState } from "react";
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
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [isButtonFocused, setIsButtonFocused] = useState(false);
    const isDisabled =
        disabled || loading || value.trim().length < minimumQueryLength;

    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: isInputFocused
                        ? theme.accent
                        : theme.controlBorder,
                },
                style,
            ]}
        >
            <TextInput
                accessibilityLabel={accessibilityLabel}
                autoCapitalize="words"
                autoCorrect={false}
                onChangeText={onChangeText}
                onBlur={() => setIsInputFocused(false)}
                onFocus={() => setIsInputFocused(true)}
                onSubmitEditing={onSubmit}
                returnKeyType="search"
                style={[
                    styles.input,
                    {
                        color: theme.text,
                        outlineColor: "transparent",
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
                onBlur={() => setIsButtonFocused(false)}
                onFocus={() => setIsButtonFocused(true)}
                onPress={onSubmit}
                style={({ pressed }) => [
                    styles.button,
                    {
                        backgroundColor: isDisabled
                            ? "transparent"
                            : pressed
                              ? theme.accent
                              : theme.accentSoft,
                        outlineColor: isButtonFocused
                            ? theme.accent
                            : "transparent",
                    },
                ]}
            >
                {({ pressed }) =>
                    loading ? (
                        <ActivityIndicator color={theme.accent} size="small" />
                    ) : (
                        <Lucide
                            color={
                                isDisabled
                                    ? theme.textSecondary
                                    : pressed
                                      ? theme.onAccent
                                      : theme.accent
                            }
                            name="search"
                            size={18}
                        />
                    )
                }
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
        borderCurve: "continuous",
        borderWidth: 1,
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
        outlineOffset: -3,
        outlineStyle: "solid",
        outlineWidth: 2,
    },
});
