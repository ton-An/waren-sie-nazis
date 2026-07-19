import { useState } from "react";
import { Lucide } from "@react-native-vector-icons/lucide";
import { Pressable, StyleSheet, View } from "react-native";
import { Link, type ExternalPathString } from "expo-router";

import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { MemberSearchResult } from "@/services/members";

interface MemberResultCardProps {
    member: MemberSearchResult;
}

function displayName(member: MemberSearchResult): string {
    return (
        [member.first_names, member.last_name].filter(Boolean).join(" ") ||
        "Unbekannter Name"
    );
}

function isExternalUrl(
    value: string | null | undefined,
): value is ExternalPathString {
    return /^https?:\/\//i.test(value ?? "");
}

function formatDate(value: string): string {
    const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (!dateOnly) {
        return value;
    }

    const [, year, month, day] = dateOnly;
    return `${day}.${month}.${year}`;
}

function formatDateRange(
    from: string | null | undefined,
    to: string | null | undefined,
): string | null {
    if (!from && !to) {
        return null;
    }

    if (!from) {
        return formatDate(to!);
    }

    if (!to || from === to) {
        return formatDate(from);
    }

    const fromDate = from.match(/^(\d{4})-01-01/);
    const toDate = to.match(/^(\d{4})-12-31/);

    if (fromDate?.[1] && fromDate[1] === toDate?.[1]) {
        return fromDate[1];
    }

    return `${formatDate(from)} – ${formatDate(to)}`;
}

function DetailRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View style={styles.detailRow}>
            <ThemedText
                selectable
                style={styles.detailLabel}
                themeColor="textSecondary"
            >
                {label}
            </ThemedText>
            <ThemedText selectable style={styles.detailValue}>
                {value}
            </ThemedText>
        </View>
    );
}

function CardImageLink({
    href,
    memberName,
}: {
    href: ExternalPathString;
    memberName: string;
}) {
    const theme = useTheme();
    const [isFocused, setIsFocused] = useState(false);

    return (
        <Link
            asChild
            href={href}
            rel="noopener noreferrer"
            target="_blank"
        >
            <Pressable
                accessibilityLabel={`Karteikarte von ${memberName} öffnen`}
                onBlur={() => setIsFocused(false)}
                onFocus={() => setIsFocused(true)}
                style={({ pressed }) => [
                    styles.imageLink,
                    {
                        backgroundColor: pressed
                            ? theme.accentSoft
                            : "transparent",
                        borderColor: theme.border,
                        outlineColor: isFocused
                            ? theme.accent
                            : "transparent",
                    },
                ]}
            >
                <Lucide color={theme.accent} name="file-symlink" size={17} />
            </Pressable>
        </Link>
    );
}

export function MemberResultCard({ member }: MemberResultCardProps) {
    const theme = useTheme();
    const cardImageUrl = isExternalUrl(member.card_image_url)
        ? member.card_image_url
        : null;
    const birthDate = formatDateRange(
        member.birth_date_from,
        member.birth_date_to,
    );
    const joinDate = formatDateRange(
        member.join_date_from,
        member.join_date_to,
    );
    const hasPersonalDetails = Boolean(
        birthDate ||
        member.birthPlaceName ||
        member.occupation ||
        member.residence,
    );
    const hasMembershipDetails = Boolean(
        joinDate || member.ortsgruppeName || member.gauName,
    );

    return (
        <View
            style={[
                styles.card,
                {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                },
            ]}
        >
            <View style={styles.header}>
                <ThemedText selectable style={styles.name}>
                    {displayName(member)}
                </ThemedText>

                {member.membership_number || cardImageUrl ? (
                    <View style={styles.headerActions}>
                        {cardImageUrl ? (
                            <CardImageLink
                                href={cardImageUrl}
                                memberName={displayName(member)}
                            />
                        ) : null}

                        {member.membership_number ? (
                            <View
                                style={[
                                    styles.membershipNumber,
                                    { backgroundColor: theme.accentSoft },
                                ]}
                            >
                                <ThemedText
                                    selectable
                                    style={styles.membershipNumberText}
                                    themeColor="accent"
                                >
                                    Mitgl.-Nr. {member.membership_number}
                                </ThemedText>
                            </View>
                        ) : null}


                    </View>
                ) : null}
            </View>

            {hasPersonalDetails ? (
                <View style={styles.section}>
                    <ThemedText
                        selectable
                        style={styles.sectionLabel}
                        themeColor="textSecondary"
                    >
                        Persönliche Angaben
                    </ThemedText>
                    <View style={styles.details}>
                        {birthDate ? (
                            <DetailRow
                                label="Geburtsdatum"
                                value={birthDate}
                            />
                        ) : null}
                        {member.birthPlaceName ? (
                            <DetailRow
                                label="Geburtsort"
                                value={member.birthPlaceName}
                            />
                        ) : null}
                        {member.occupation ? (
                            <DetailRow
                                label="Beruf"
                                value={member.occupation}
                            />
                        ) : null}
                        {member.residence ? (
                            <DetailRow
                                label="Wohnort"
                                value={member.residence}
                            />
                        ) : null}
                    </View>
                </View>
            ) : null}

            {hasMembershipDetails ? (
                <View
                    style={[
                        styles.section,
                        styles.membershipSection,
                        { borderColor: theme.border },
                    ]}
                >
                    <ThemedText
                        selectable
                        style={styles.sectionLabel}
                        themeColor="textSecondary"
                    >
                        Mitgliedschaft
                    </ThemedText>
                    <View style={styles.details}>
                        {joinDate ? (
                            <DetailRow
                                label="Eintritt"
                                value={joinDate}
                            />
                        ) : null}
                        {member.ortsgruppeName ? (
                            <DetailRow
                                label="Ortsgruppe"
                                value={member.ortsgruppeName}
                            />
                        ) : null}
                        {member.gauName ? (
                            <DetailRow
                                label="Gau"
                                value={member.gauName}
                            />
                        ) : null}
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: Spacing.three,
        padding: Spacing.three,
        borderRadius: 16,
        borderCurve: "continuous",
        borderWidth: 1,
    },
    header: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "flex-start",
        columnGap: Spacing.three,
        rowGap: Spacing.two,
    },
    headerActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.three,
    },
    name: {
        flexGrow: 1,
        flexShrink: 1,
        fontSize: 20,
        lineHeight: 26,
        fontWeight: 700,
    },
    membershipNumber: {
        paddingHorizontal: Spacing.two,
        paddingVertical: Spacing.one,
        borderRadius: 999,
    },
    membershipNumberText: {
        fontSize: 12,
        lineHeight: 18,
        fontWeight: 700,
        fontVariant: ["tabular-nums"],
    },
    imageLink: {
        width: 32,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 10,
        borderCurve: "continuous",
        borderWidth: 1,
        outlineOffset: 2,
        outlineStyle: "solid",
        outlineWidth: 2,
    },
    section: {
        gap: Spacing.two,
    },
    membershipSection: {
        paddingTop: Spacing.three,
        borderTopWidth: 1,
    },
    sectionLabel: {
        fontSize: 12,
        lineHeight: 18,
        fontWeight: 600,
    },
    details: {
        flexDirection: "row",
        flexWrap: "wrap",
        columnGap: Spacing.three,
        rowGap: Spacing.three,
    },
    detailRow: {
        flexGrow: 1,
        flexBasis: 180,
        minWidth: 0,
        gap: Spacing.half,
    },
    detailLabel: {
        fontSize: 12,
        lineHeight: 17,
        fontWeight: 500,
    },
    detailValue: {
        flexShrink: 1,
        fontSize: 15,
        lineHeight: 21,
        fontWeight: 500,
    },
});
