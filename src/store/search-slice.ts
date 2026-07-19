import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
    searchMembersByName,
    type MemberSearchResult,
} from "@/services/members";

type SearchStatus = "idle" | "loading" | "succeeded" | "failed";

interface SearchState {
    query: string;
    results: MemberSearchResult[];
    status: SearchStatus;
    error: string | null;
    currentRequestId: string | null;
}

const initialState: SearchState = {
    query: "",
    results: [],
    status: "idle",
    error: null,
    currentRequestId: null,
};

export const searchMembers = createAsyncThunk<
    MemberSearchResult[],
    string,
    { rejectValue: string }
>("search/searchMembers", async (query, { rejectWithValue }) => {
    try {
        return await searchMembersByName(query);
    } catch (error) {
        return rejectWithValue(
            error instanceof Error
                ? error.message
                : "Die Suche ist fehlgeschlagen.",
        );
    }
});

const searchSlice = createSlice({
    name: "search",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(searchMembers.pending, (state, action) => {
                state.query = action.meta.arg.trim();
                state.status = "loading";
                state.error = null;
                state.currentRequestId = action.meta.requestId;
            })
            .addCase(searchMembers.fulfilled, (state, action) => {
                if (state.currentRequestId !== action.meta.requestId) {
                    return;
                }

                state.results = action.payload;
                state.status = "succeeded";
                state.currentRequestId = null;
            })
            .addCase(searchMembers.rejected, (state, action) => {
                if (state.currentRequestId !== action.meta.requestId) {
                    return;
                }

                state.results = [];
                state.status = "failed";
                state.error = action.payload ?? "Die Suche ist fehlgeschlagen.";
                state.currentRequestId = null;
            });
    },
});

export default searchSlice.reducer;
