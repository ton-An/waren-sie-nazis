import { Query, type Models } from "appwrite";

import { tablesDB } from "@/lib/appwrite";

type LocationKind = "birth_place" | "ortsgruppe" | "gau";

type LocationRow = Models.Row & {
    name: string;
    coordinates: [number, number] | null;
};

export interface Member extends Models.Row {
    first_names: string | null;
    last_name: string | null;
    membership_number?: string | null;
    birth_date_from?: string | null;
    birth_date_to?: string | null;
    birth_place?: string | null;
    join_date_from?: string | null;
    join_date_to?: string | null;
    residence?: string | null;
    occupation?: string | null;
    ortsgruppe?: string | null;
    gau?: string | null;
    card_image_url?: string | null;
}

export interface MemberLocation {
    id: string;
    kind: LocationKind;
    name: string;
    coordinates: [number, number];
}

export interface MemberSearchResult extends Member {
    birthPlaceName: string | null;
    ortsgruppeName: string | null;
    gauName: string | null;
    locations: MemberLocation[];
}

function requireConfig(value: string | undefined, variableName: string): string {
    if (!value) {
        throw new Error(`Missing Appwrite configuration: ${variableName}`);
    }

    return value;
}

const databaseId = requireConfig(
    process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID,
    "EXPO_PUBLIC_APPWRITE_DATABASE_ID",
);
const tableId = "members";
const SEARCH_RESULT_LIMIT = 25;

const locationTables: Array<{
    field: LocationKind;
    tableId: string;
}> = [
    { field: "birth_place", tableId: "places" },
    { field: "ortsgruppe", tableId: "ortsgruppen" },
    { field: "gau", tableId: "gau" },
];

async function loadLocations(
    members: Member[],
    field: LocationKind,
    referenceTableId: string,
): Promise<Map<string, LocationRow>> {
    const ids = [
        ...new Set(
            members
                .map((member) => member[field])
                .filter((id): id is string => Boolean(id)),
        ),
    ];

    if (ids.length === 0) {
        return new Map();
    }

    try {
        const response = await tablesDB.listRows<LocationRow>({
            databaseId,
            tableId: referenceTableId,
            queries: [Query.equal("$id", ids), Query.limit(ids.length)],
            total: false,
        });

        return new Map(response.rows.map((location) => [location.$id, location]));
    } catch (error) {
        console.warn(`Could not load ${referenceTableId} map locations.`, error);
        return new Map();
    }
}

async function addLocations(members: Member[]): Promise<MemberSearchResult[]> {
    const locationMaps = await Promise.all(
        locationTables.map(({ field, tableId: referenceTableId }) =>
            loadLocations(members, field, referenceTableId),
        ),
    );

    return members.map((member) => {
        const resolvedLocations = locationTables.map(({ field }, index) => {
            const locationId = member[field];
            return locationId
                ? locationMaps[index].get(locationId)
                : undefined;
        });

        return {
            ...member,
            birthPlaceName: resolvedLocations[0]?.name ?? null,
            ortsgruppeName: resolvedLocations[1]?.name ?? null,
            gauName: resolvedLocations[2]?.name ?? null,
            locations: locationTables.flatMap(({ field }, index) => {
                const location = resolvedLocations[index];

                if (!location?.coordinates) {
                    return [];
                }

                return [
                    {
                        id: location.$id,
                        kind: field,
                        name: location.name,
                        coordinates: location.coordinates,
                    },
                ];
            }),
        };
    });
}

export async function searchMembersByName(
    name: string,
): Promise<MemberSearchResult[]> {
    const searchTerm = name.trim();

    if (searchTerm.length < 3) {
        return [];
    }

    const queries = (attribute: "first_names" | "last_name") => [
        Query.search(attribute, searchTerm),
        Query.limit(SEARCH_RESULT_LIMIT),
    ];

    const [firstNameMatches, lastNameMatches] = await Promise.all([
        tablesDB.listRows<Member>({
            databaseId,
            tableId,
            queries: queries("first_names"),
            total: false,
        }),
        tablesDB.listRows<Member>({
            databaseId,
            tableId,
            queries: queries("last_name"),
            total: false,
        }),
    ]);

    const uniqueMatches = new Map<string, Member>();

    for (const member of [...lastNameMatches.rows, ...firstNameMatches.rows]) {
        uniqueMatches.set(member.$id, member);
    }

    return addLocations(
        [...uniqueMatches.values()].slice(0, SEARCH_RESULT_LIMIT),
    );
}
