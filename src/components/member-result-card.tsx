import { Lucide } from "@react-native-vector-icons/lucide";
import { StyleSheet, View } from "react-native";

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

type DetailIcon =
    | "briefcase-business"
    | "cake"
    | "calendar-check"
    | "flag"
    | "hash"
    | "house"
    | "map-pin"
    | "users";

function DetailRow({ icon, value }: { icon: DetailIcon; value: string }) {
    const theme = useTheme();

    return (
        <View style={styles.detailRow}>
            <Lucide color={theme.textSecondary} name={icon} size={17} />
            <ThemedText
                selectable
                style={styles.detailText}
                themeColor="textSecondary"
                type="small"
            >
                {value}
            </ThemedText>
        </View>
    );
}

export function MemberResultCard({ member }: MemberResultCardProps) {
    const theme = useTheme();
    const birthDate = formatDateRange(
        member.birth_date_from,
        member.birth_date_to,
    );
    const joinDate = formatDateRange(
        member.join_date_from,
        member.join_date_to,
    );

    return (
        <View
            style={[styles.card, { borderColor: theme.border }]}
        >
            <ThemedText selectable type="smallBold">
                {displayName(member)}
            </ThemedText>

            <View style={styles.details}>
                {birthDate ? <DetailRow icon="cake" value={birthDate} /> : null}
                {member.birthPlaceName ? (
                    <DetailRow icon="map-pin" value={member.birthPlaceName} />
                ) : null}
                {member.occupation ? (
                    <DetailRow
                        icon="briefcase-business"
                        value={member.occupation}
                    />
                ) : null}
                {member.residence ? (
                    <DetailRow icon="house" value={member.residence} />
                ) : null}
                {member.membership_number ? (
                    <DetailRow icon="hash" value={member.membership_number} />
                ) : null}
                {joinDate ? (
                    <DetailRow icon="calendar-check" value={joinDate} />
                ) : null}
                {member.ortsgruppeName ? (
                    <DetailRow icon="users" value={member.ortsgruppeName} />
                ) : null}
                {member.gauName ? (
                    <DetailRow icon="flag" value={member.gauName} />
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: Spacing.two,
        paddingHorizontal: Spacing.three,
        paddingVertical: Spacing.four,
        borderBottomWidth: 1,
    },
    details: {
        flexDirection: "row",
        flexWrap: "wrap",
        columnGap: Spacing.three,
        rowGap: Spacing.two,
    },
    detailRow: {
        flexDirection: "row",
        alignItems: "center",
        maxWidth: "100%",
        gap: Spacing.two,
    },
    detailText: {
        flexShrink: 1,
    },
});
