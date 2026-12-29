import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import API, { getErrorMessage } from "../../utils/axios";
import { logout } from "./authSlice";

export const getConversations = createAsyncThunk(
  "chat/getConversations",
  async (_, thunkAPI) => {
    try {
      const res = await API.get("/messages/conversations");
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErrorMessage(err));
    }
  },
);

export const getMessages = createAsyncThunk(
  "chat/getMessages",
  async (userId, thunkAPI) => {
    try {
      const res = await API.get(`/messages/${userId}`);
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErrorMessage(err));
    }
  },
);

export const sendMessageAPI = createAsyncThunk(
  "chat/sendMessage",
  async (data, thunkAPI) => {
    try {
      const res = await API.post("/messages", data);
      return res.data;
    } catch (err) {
      return thunkAPI.rejectWithValue(getErrorMessage(err));
    }
  },
);

const initialState = {
  conversations: [],
  messages: [],
  selectedUser: null,
  onlineUsers: [],
  typingUser: null,
  unreadCounts: {}, // { userId: count }
  error: null,
};

const chatSlice = createSlice({
  name: "chat",
  initialState,

  reducers: {
    setSelectedUser: (state, action) => {
      state.selectedUser = action.payload;
      state.messages = [];
      state.typingUser = null;
      state.error = null;
    },

    setTypingUser: (state, action) => {
      state.typingUser = action.payload;
    },

    addMessage: (state, action) => {
      const isKnown = state.messages.some((m) => m._id === action.payload._id);
      if (!isKnown) state.messages.push(action.payload);
    },

    // Shows the newest message and moves its conversation to the top.
    updateConversationLastMessage: (state, action) => {
      const msg = action.payload;
      const index = state.conversations.findIndex((conv) => conv._id === msg.conversationId);
      if (index === -1) return;

      const [conversation] = state.conversations.splice(index, 1);
      conversation.lastMessage = msg.message;
      conversation.updatedAt = msg.createdAt;
      state.conversations.unshift(conversation);
    },

    markMessagesSeen: (state, action) => {
      const { conversationId, sender } = action.payload;
      state.messages.forEach((msg) => {
        if (msg.conversationId === conversationId && msg.sender === sender) msg.seen = true;
      });
    },

    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },

    setUserOnline: (state, action) => {
      if (!state.onlineUsers.includes(action.payload)) state.onlineUsers.push(action.payload);
    },

    setUserOffline: (state, action) => {
      state.onlineUsers = state.onlineUsers.filter((id) => id !== action.payload);
    },

    incrementUnread: (state, action) => {
      state.unreadCounts[action.payload] = (state.unreadCounts[action.payload] || 0) + 1;
    },

    clearUnread: (state, action) => {
      state.unreadCounts[action.payload] = 0;
    },
  },

  extraReducers: (builder) => {
    builder
      // The next person to sign in on this browser must not see these chats.
      .addCase(logout, () => initialState)
      .addCase(getConversations.fulfilled, (state, action) => {
        state.conversations = action.payload;
      })
      .addCase(getMessages.fulfilled, (state, action) => {
        // Ignore a slow answer for a chat that is no longer open.
        if (state.selectedUser?._id === action.meta.arg) state.messages = action.payload;
      })
      .addCase(sendMessageAPI.pending, (state) => {
        state.error = null;
      })
      .addCase(sendMessageAPI.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const {
  setSelectedUser,
  setTypingUser,
  addMessage,
  updateConversationLastMessage,
  markMessagesSeen,
  setOnlineUsers,
  setUserOnline,
  setUserOffline,
  incrementUnread,
  clearUnread,
} = chatSlice.actions;

export default chatSlice.reducer;
