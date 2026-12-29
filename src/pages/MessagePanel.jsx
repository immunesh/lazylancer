import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import socket from "../socket";
import API from "../utils/axios";
import UserAvatar from "../components/UserAvatar";
import {
  getConversations,
  getMessages,
  sendMessageAPI,
  setSelectedUser,
  addMessage,
  updateConversationLastMessage,
  markMessagesSeen,
  setTypingUser,
  incrementUnread,
  clearUnread,
} from "../redux/slices/chatSlice";

const TYPING_PAUSE_MS = 1000;

const formatTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// The sender sees the ticks change; failing to report "seen" is not worth an error.
const reportSeen = (conversationId) =>
  API.put("/messages/seen", { conversationId }).catch(() => {});

const MessagesPanel = () => {
  const dispatch = useDispatch();

  const currentUserId = useSelector((state) => state.profile.data?.user?._id);
  const { conversations, messages, selectedUser, onlineUsers, typingUser, unreadCounts, error } =
    useSelector((state) => state.chat);
  const selectedId = selectedUser?._id;

  const [message, setMessage] = useState("");
  const [people, setPeople] = useState([]);
  const typingTimer = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    dispatch(getConversations());
    API.get("/user")
      .then((res) => setPeople(res.data))
      .catch(() => {});

    return () => {
      clearTimeout(typingTimer.current);
      dispatch(setSelectedUser(null));
    };
  }, [dispatch]);

  useEffect(() => {
    const handleReceive = (msg) => {
      dispatch(updateConversationLastMessage(msg));

      if (msg.sender === selectedId) {
        dispatch(addMessage(msg));
        reportSeen(msg.conversationId);
      } else {
        dispatch(incrementUnread(msg.sender));
      }
      // The first message from someone new: fetch the conversation it created.
      if (!conversations.some((conv) => conv._id === msg.conversationId)) {
        dispatch(getConversations());
      }
    };

    socket.on("receiveMessage", handleReceive);
    return () => socket.off("receiveMessage", handleReceive);
  }, [selectedId, conversations, dispatch]);

  useEffect(() => {
    const handleSeen = (payload) => dispatch(markMessagesSeen(payload));
    const handleTyping = ({ sender }) => dispatch(setTypingUser(sender));
    const handleStopTyping = () => dispatch(setTypingUser(null));

    socket.on("messageSeen", handleSeen);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    return () => {
      socket.off("messageSeen", handleSeen);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
    };
  }, [dispatch]);

  useEffect(() => {
    // Scrolls only the list; scrollIntoView would move the whole page as well.
    const list = listRef.current;
    list.scrollTop = list.scrollHeight;
  }, [messages]);

  const stopTyping = (receiver) => {
    clearTimeout(typingTimer.current);
    if (receiver) socket.emit("stopTyping", { receiver });
  };

  const openChat = (user, conversationId) => {
    stopTyping(selectedId);
    setMessage("");
    dispatch(setSelectedUser(user));
    dispatch(clearUnread(user._id));
    dispatch(getMessages(user._id));
    if (conversationId) reportSeen(conversationId);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim() || !selectedId) return;

    stopTyping(selectedId);
    const res = await dispatch(sendMessageAPI({ receiver: selectedId, message }));
    // On failure the text stays in the box so it can be sent again.
    if (!sendMessageAPI.fulfilled.match(res)) return;

    setMessage("");
    dispatch(addMessage(res.payload));
    dispatch(updateConversationLastMessage(res.payload));
    if (!conversations.some((conv) => conv._id === res.payload.conversationId)) {
      dispatch(getConversations());
    }
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    socket.emit("typing", { receiver: selectedId });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => stopTyping(selectedId), TYPING_PAUSE_MS);
  };

  const chats = conversations
    .map((conv) => ({ conv, user: conv.members?.find((m) => m && m._id !== currentUserId) }))
    .filter(({ user }) => user);
  const newContacts = people.filter(
    (person) => !chats.some(({ user }) => user._id === person._id)
  );

  return (
    <div className="w-full">
      <div className="flex h-[80vh] rounded-[2rem] overflow-hidden border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none relative">
        {/* Subtle top glare */}
        <div className="hidden dark:block absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent z-20 pointer-events-none" />

        {/* SIDEBAR */}
        <div className="w-[120px] sm:w-[280px] flex-shrink-0 overflow-y-auto border-r border-gray-200 dark:border-[#262626] bg-gray-50/50 dark:bg-[#0a0a0a]/50">
          <div className="p-5 text-lg font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wide border-b border-gray-200 dark:border-[#262626]">
            Messages
          </div>

          {newContacts.length > 0 && (
            <div className="p-4 border-b border-gray-200 dark:border-[#262626]">
              <select
                aria-label="Start a new chat"
                value=""
                onChange={(e) => openChat(people.find((p) => p._id === e.target.value))}
                className="w-full p-2.5 rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#121212] text-sm text-gray-900 dark:text-gray-100"
              >
                <option value="" disabled>
                  + New chat
                </option>
                {newContacts.map((person) => (
                  <option key={person._id} value={person._id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {chats.map(({ conv, user }) => (
            <button
              type="button"
              key={conv._id}
              onClick={() => openChat(user, conv._id)}
              className={`w-full text-left flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 transition ${
                user._id === selectedId ? "bg-gray-100 dark:bg-white/5" : ""
              }`}
            >
              <UserAvatar user={user} className="w-9 h-9 shrink-0" />

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{conv.lastMessage}</p>
              </div>

              <div className="hidden sm:flex flex-col items-end gap-1">
                <p className="text-xs text-gray-400">{formatTime(conv.updatedAt)}</p>
                {unreadCounts[user._id] > 0 && (
                  <span className="bg-indigo-500 text-white text-xs px-2 py-0.5 rounded-full min-w-[20px] text-center">
                    {unreadCounts[user._id]}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* CHAT */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="px-6 py-5 border-b border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] relative z-10 shadow-sm dark:shadow-none">
            <div className="font-bold text-gray-900 dark:text-white">
              {selectedUser?.name || "Select user"}
            </div>

            {selectedUser && (
              <div className="text-xs font-medium text-gray-500 mt-1">
                {onlineUsers.includes(selectedId) ? (
                  <span className="text-green-500 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>{" "}
                    Online
                  </span>
                ) : (
                  "Offline"
                )}
              </div>
            )}
          </div>

          {/* MESSAGES */}
          <div ref={listRef} className="flex-1 overflow-y-auto py-6 bg-gray-50 dark:bg-[#121212] shadow-inner relative">
            <div className="max-w-3xl mx-auto px-4 space-y-3">
              {messages.map((msg) => {
                const isMe = msg.sender === currentUserId;

                return (
                  <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`px-5 py-3 rounded-2xl text-sm break-words whitespace-pre-wrap shadow-sm max-w-[80%] sm:max-w-[65%] font-medium ${
                        isMe
                          ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-500/20 rounded-tr-none"
                          : "bg-white dark:bg-[#1a1a1a] text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-[#333333] rounded-tl-none shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
                      }`}
                    >
                      <div>{msg.message}</div>

                      <div className="flex justify-end gap-1 mt-1 text-[10px] opacity-70">
                        <span>{formatTime(msg.createdAt)}</span>
                        {isMe && <span>{msg.seen ? "✓✓" : "✓"}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {selectedId && typingUser === selectedId && (
            <div className="text-xs text-gray-400 px-6 py-1">Typing...</div>
          )}
          {error && <div className="text-xs text-red-500 px-6 py-1">{error}</div>}

          {/* INPUT */}
          <form
            onSubmit={handleSend}
            className="p-5 border-t border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] flex gap-4 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.02)] dark:shadow-none"
          >
            <input
              value={message}
              onChange={handleTyping}
              disabled={!selectedId}
              maxLength={2000}
              placeholder="Write a message..."
              className="flex-1 min-w-0 px-5 py-3.5 rounded-xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#121212] shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600"
            />

            <button
              type="submit"
              disabled={!selectedId || !message.trim()}
              className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold shadow-[0_4px_15px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_25px_rgba(99,102,241,0.4)] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default MessagesPanel;
