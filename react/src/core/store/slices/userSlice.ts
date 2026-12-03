import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  UpdateUserPayload,
  User,
  UserFilters,
  UserMutationPayload,
  UsersResponse
} from '@services/api/user/userTypes';

export type UserFormMode = 'create' | 'edit' | null;
export type UserRequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

interface UserState {
  items: User[];
  total: number;
  offset: number;
  limit: number;
  listKey: string | null;
  listRequestId: string | null;
  listStatus: UserRequestStatus;
  saveStatus: UserRequestStatus;
  deleteStatus: UserRequestStatus;
  formMode: UserFormMode;
  selectedUser: User | null;
  deleteUserId: number | null;
  error: string | null;
}

interface HydrateUsersPayload {
  filters: UserFilters;
  data: UsersResponse;
}

const initialState: UserState = {
  items: [],
  total: 0,
  offset: 0,
  limit: 10,
  listKey: null,
  listRequestId: null,
  listStatus: 'idle',
  saveStatus: 'idle',
  deleteStatus: 'idle',
  formMode: null,
  selectedUser: null,
  deleteUserId: null,
  error: null
};

export function getUserListKey(filters: UserFilters): string {
  return JSON.stringify(filters);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected user error';
}

export const fetchUsers = createAsyncThunk<UsersResponse, UserFilters, { rejectValue: string }>(
  'user/fetchUsers',
  async (filters, { rejectWithValue }) => {
    try {
      const { getUsers } = await import('@services/api/user/userApi');
      const response = await getUsers(filters);
      return response.success ? response : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const createUser = createAsyncThunk<User, UserMutationPayload, { rejectValue: string }>(
  'user/createUser',
  async (values, { rejectWithValue }) => {
    try {
      const { createUser: createUserRequest } = await import('@services/api/user/userApi');
      const response = await createUserRequest(values);
      if (!response.success || !response.user) return rejectWithValue(response.message);
      return response.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const updateUser = createAsyncThunk<User, UpdateUserPayload, { rejectValue: string }>(
  'user/updateUser',
  async (payload, { rejectWithValue }) => {
    try {
      const { updateUser: updateUserRequest } = await import('@services/api/user/userApi');
      const response = await updateUserRequest(payload);
      if (!response.success || !response.user) return rejectWithValue(response.message);
      return response.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const deleteUser = createAsyncThunk<number, number, { rejectValue: string }>(
  'user/deleteUser',
  async (id, { rejectWithValue }) => {
    try {
      const { deleteUser: deleteUserRequest } = await import('@services/api/user/userApi');
      const response = await deleteUserRequest(id);
      return response.success ? id : rejectWithValue(response.message);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    hydrateUsers(state, action: PayloadAction<HydrateUsersPayload>) {
      const { filters, data } = action.payload;
      state.items = data.users;
      state.total = data.total_users;
      state.offset = data.offset;
      state.limit = data.limit;
      state.listKey = getUserListKey(filters);
      state.listStatus = 'succeeded';
      state.error = null;
    },
    openCreateUser(state) {
      state.formMode = 'create';
      state.selectedUser = null;
      state.saveStatus = 'idle';
    },
    openEditUser(state, action: PayloadAction<User>) {
      state.formMode = 'edit';
      state.selectedUser = action.payload;
      state.saveStatus = 'idle';
    },
    closeUserForm(state) {
      state.formMode = null;
      state.selectedUser = null;
      state.saveStatus = 'idle';
    },
    openUserDelete(state, action: PayloadAction<number>) {
      state.deleteUserId = action.payload;
      state.deleteStatus = 'idle';
    },
    closeUserDelete(state) {
      state.deleteUserId = null;
      state.deleteStatus = 'idle';
    },
    clearUserError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state, action) => {
        state.listKey = getUserListKey(action.meta.arg);
        state.listRequestId = action.meta.requestId;
        state.listStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.items = action.payload.users;
        state.total = action.payload.total_users;
        state.offset = action.payload.offset;
        state.limit = action.payload.limit;
        state.listRequestId = null;
        state.listStatus = 'succeeded';
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.listRequestId = null;
        state.listStatus = action.meta.aborted ? 'idle' : 'failed';
        state.error = action.meta.aborted ? null : (action.payload ?? action.error.message ?? null);
      })
      .addCase(createUser.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.total += 1;
        state.saveStatus = 'succeeded';
      })
      .addCase(createUser.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(updateUser.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        const index = state.items.findIndex((user) => user.id === action.payload.id);
        if (index !== -1) state.items[index] = { ...state.items[index], ...action.payload };
        state.selectedUser = state.selectedUser
          ? { ...state.selectedUser, ...action.payload }
          : action.payload;
        state.saveStatus = 'succeeded';
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      })
      .addCase(deleteUser.pending, (state) => {
        state.deleteStatus = 'loading';
        state.error = null;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.items = state.items.filter((user) => user.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.deleteUserId = null;
        state.deleteStatus = 'succeeded';
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.deleteStatus = 'failed';
        state.error = action.payload ?? action.error.message ?? null;
      });
  },
  selectors: {
    selectUsers: (state) => state.items,
    selectUserTotal: (state) => state.total,
    selectUserLimit: (state) => state.limit,
    selectUserListKey: (state) => state.listKey,
    selectUserListStatus: (state) => state.listStatus,
    selectUserSaveStatus: (state) => state.saveStatus,
    selectUserDeleteStatus: (state) => state.deleteStatus,
    selectUserFormMode: (state) => state.formMode,
    selectSelectedUser: (state) => state.selectedUser,
    selectDeleteUserId: (state) => state.deleteUserId,
    selectUserError: (state) => state.error
  }
});

export const userReducer = userSlice.reducer;
export const {
  clearUserError,
  closeUserDelete,
  closeUserForm,
  hydrateUsers,
  openCreateUser,
  openEditUser,
  openUserDelete
} = userSlice.actions;
export const {
  selectDeleteUserId,
  selectSelectedUser,
  selectUserDeleteStatus,
  selectUserError,
  selectUserFormMode,
  selectUserListKey,
  selectUserListStatus,
  selectUserLimit,
  selectUsers,
  selectUserSaveStatus,
  selectUserTotal
} = userSlice.selectors;
