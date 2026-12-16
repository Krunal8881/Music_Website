import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

function getId(value) {
  return typeof value === "string" ? value : value?._id || value?.id;
}

function getOtherParticipant(conversation, userId) {
  return conversation.participants.find((participant) => getId(participant) !== userId);
}

function sortMessages(messages) {
  const unique = new Map(messages.map((message) => [message._id, message]));
  return [...unique.values()].sort(
    (first, second) => new Date(first.createdAt) - new Date(second.createdAt),
  );
}

export default function MessagesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const requestedConversationId = location.state?.conversationId || "";
  const requestedConversation = location.state?.conversation;
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [draft, setDraft] = useState("");
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const socketRef = useRef(null);
  const selectedIdRef = useRef("");

  useEffect(() => {
    let active = true;
    api
      .get("/messages/conversations")
      .then(({ data }) => {
        if (!active) return;
        setConversations((current) => {
          const known = new Map(data.conversations.map((item) => [item._id, item]));
          if (requestedConversation && !known.has(requestedConversation._id)) {
            known.set(requestedConversation._id, requestedConversation);
          }
          for (const conversation of current) {
            if (!known.has(conversation._id)) known.set(conversation._id, conversation);
          }
          return [...known.values()].sort(
            (first, second) =>
              new Date(second.lastMessageAt) - new Date(first.lastMessageAt),
          );
        });
        const initialConversation =
          data.conversations.find((item) => item._id === requestedConversationId) ||
          requestedConversation ||
          data.conversations[0];
        const initialId = initialConversation?._id || requestedConversationId;
        if (initialId) {
          setSelectedId(initialId);
          selectedIdRef.current = initialId;
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load conversations.");
        }
      })
      .finally(() => {
        if (active) setIsLoadingConversations(false);
      });

    return () => {
      active = false;
    };
  }, [requestedConversation, requestedConversationId]);

  useEffect(() => {
    const socketBaseUrl = (api.defaults.baseURL || "http://localhost:5000/api")
      .replace(/\/api\/?$/, "");
    const socket = io(socketBaseUrl, { withCredentials: true });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      setError("");
      const conversationId = selectedIdRef.current;
      if (conversationId) {
        api
          .get(`/messages/conversations/${conversationId}/messages`, {
            params: { page: 1, limit: 30 },
          })
          .then(({ data }) => {
            if (selectedIdRef.current === conversationId) {
              setMessages((current) => sortMessages([...current, ...data.items]));
              setTotalPages(data.totalPages);
            }
          })
          .catch(() => {
            setError("Unable to refresh messages after reconnecting.");
          });
      }
    });
    socket.on("disconnect", () => setSocketConnected(false));
    socket.on("connect_error", () => {
      setSocketConnected(false);
      setError("Unable to connect to secure messaging. Refresh your session and try again.");
    });
    socket.on("message:new", (message) => {
      const conversationId = getId(message.conversation);
      setConversations((current) =>
        [
          ...current.filter((conversation) => conversation._id !== conversationId),
          {
            ...(current.find((conversation) => conversation._id === conversationId) || {
              _id: conversationId,
              participants: message.participants || [],
            }),
            lastMessageAt: message.createdAt,
          },
        ]
          .sort(
            (first, second) =>
              new Date(second.lastMessageAt) - new Date(first.lastMessageAt),
          ),
      );
      if (selectedIdRef.current === conversationId) {
        setMessages((current) => sortMessages([...current, message]));
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    setIsLoadingMessages(true);
    setError("");
    api
      .get(`/messages/conversations/${selectedId}/messages`, {
        params: { page, limit: 30 },
      })
      .then(({ data }) => {
        if (!active) return;
        setMessages((current) =>
          page === 1
            ? sortMessages(data.items)
            : sortMessages([...data.items, ...current]),
        );
        setTotalPages(data.totalPages);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load messages.");
        }
      })
      .finally(() => {
        if (active) setIsLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, page]);

  function selectConversation(conversationId) {
    selectedIdRef.current = conversationId;
    setSelectedId(conversationId);
    setMessages([]);
    setPage(1);
    setTotalPages(0);
    setError("");
  }

  async function searchMusicians(event) {
    event.preventDefault();
    setError("");
    setIsSearching(true);
    try {
      const { data } = await api.get("/users/search", {
        params: { q: searchText.trim(), limit: 8 },
      });
      setSearchResults(data.items.filter((candidate) => candidate.id !== user.id));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to search musicians.");
    } finally {
      setIsSearching(false);
    }
  }

  async function startConversation(recipientId) {
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/messages/conversations", { recipientId });
      const conversation = data.conversation;
      setConversations((current) => {
        const existing = current.find((item) => item._id === conversation._id);
        return existing
          ? current
          : [conversation, ...current];
      });
      selectConversation(conversation._id);
      setSearchResults([]);
      setSearchText("");
      setNotice("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to start a conversation.");
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !selectedId) return;
    setError("");

    if (!socketRef.current?.connected) {
      setError("Messaging is disconnected. Wait for it to reconnect before sending.");
      return;
    }

    socketRef.current.emit(
      "message:send",
      { conversationId: selectedId, body },
      (result) => {
        if (!result?.ok) {
          setError(result?.error || "Unable to send this message.");
          return;
        }
        setDraft("");
        if (result.warning) setNotice(result.warning);
      },
    );
  }

  const selectedConversation = conversations.find(
    (conversation) => conversation._id === selectedId,
  );
  const otherParticipant = selectedConversation
    ? getOtherParticipant(selectedConversation, user.id)
    : null;

  return (
    <main className="messages-page min-h-screen bg-ink px-4 py-6 text-white sm:px-7">
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-5">
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/projects">Projects</Link>
            <Link className="text-white/55 hover:text-white" to="/profile">Profile</Link>
          </nav>
        </header>
        <section className="py-7">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">One-to-one</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">Messages</h1>
            <p className={`text-xs ${socketConnected ? "text-lime" : "text-white/40"}`} role="status" aria-live="polite">
              {socketConnected ? "Secure connection active" : "Connecting securely…"}
            </p>
          </div>
        </section>

        {error && <p className="mb-4 rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>}
        {notice && <p className="mb-4 text-sm text-lime" role="status">{notice}</p>}

        <div className="grid min-h-[65vh] overflow-hidden rounded-2xl border border-white/10 bg-panel lg:grid-cols-[320px_1fr]">
          <aside className="messages-sidebar border-b border-white/10 p-4 lg:border-b-0 lg:border-r">
            <form className="flex gap-2" onSubmit={searchMusicians}>
              <label className="sr-only" htmlFor="message-search">Find a musician</label>
              <input id="message-search" className="min-w-0 flex-1 rounded-full border border-white/10 bg-ink px-3 py-2 text-sm text-white outline-none focus:border-lime/50" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Start a conversation" maxLength={80} />
              <button className="rounded-full border border-white/15 px-3 text-xs text-white/70 disabled:opacity-50" disabled={isSearching}>{isSearching ? "…" : "Find"}</button>
            </form>
            {searchResults.length > 0 && (
              <div className="mt-3 space-y-1 rounded-xl border border-white/10 bg-ink p-2">
                {searchResults.map((candidate) => (
                  <button className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-white/[0.05]" key={candidate.id} onClick={() => startConversation(candidate.id)}>
                    <span>
                      <span className="block text-sm">{candidate.name}</span>
                      <span className="mt-0.5 block text-xs capitalize text-white/40">{candidate.role}</span>
                    </span>
                    <span className="text-xs text-lime">Message</span>
                  </button>
                ))}
              </div>
            )}
            <h2 className="mb-3 mt-6 text-xs uppercase tracking-[0.16em] text-white/40">Your conversations</h2>
            {isLoadingConversations ? (
              <p className="py-5 text-sm text-white/40">Loading…</p>
            ) : conversations.length ? (
              <div className="space-y-1">
                {conversations.map((conversation) => {
                  const person = getOtherParticipant(conversation, user.id);
                  return (
                    <button className={`w-full rounded-xl px-3 py-3 text-left transition ${selectedId === conversation._id ? "bg-lime/10" : "hover:bg-white/[0.04]"}`} key={conversation._id} onClick={() => selectConversation(conversation._id)}>
                      <span className="block truncate text-sm font-medium">{person?.name || "Musician"}</span>
                      <span className="mt-1 block text-xs capitalize text-white/40">{person?.role || "Collaborator"}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="py-4 text-sm leading-6 text-white/40">No conversations yet. Search for a musician to say hello.</p>
            )}
          </aside>

          <section className="flex min-h-[55vh] flex-col">
            {selectedConversation ? (
              <>
                <header className="border-b border-white/10 px-5 py-4">
                  <Link className="font-medium hover:text-lime" to={otherParticipant ? `/musicians/${getId(otherParticipant)}` : "/musicians"}>
                    {otherParticipant?.name || "Musician"}
                  </Link>
                  <p className="mt-1 text-xs capitalize text-white/40">{otherParticipant?.role || "Private conversation"}</p>
                </header>
                <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" role="log" aria-label="Conversation messages" aria-live="polite">
                  {page < totalPages && (
                    <button className="mx-auto block text-xs text-lime hover:underline disabled:opacity-50" disabled={isLoadingMessages} onClick={() => setPage((current) => current + 1)}>
                      {isLoadingMessages ? "Loading…" : "Load older messages"}
                    </button>
                  )}
                  {messages.map((message) => {
                    const senderId = getId(message.sender);
                    const isOwnMessage = senderId === user.id;
                    return (
                      <div className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`} key={message._id}>
                        <article className={`max-w-[85%] rounded-2xl px-4 py-3 ${isOwnMessage ? "bg-lime text-ink" : "bg-ink text-white"}`}>
                          {!isOwnMessage && <p className="mb-1 text-xs font-semibold text-lime">{message.sender?.name || otherParticipant?.name}</p>}
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>
                          <time className={`mt-1 block text-right text-[10px] ${isOwnMessage ? "text-ink/55" : "text-white/35"}`} dateTime={message.createdAt}>
                            {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </time>
                        </article>
                      </div>
                    );
                  })}
                  {isLoadingMessages && messages.length === 0 && <p className="py-10 text-center text-sm text-white/40">Loading messages…</p>}
                  {!isLoadingMessages && messages.length === 0 && <p className="py-10 text-center text-sm text-white/40">No messages yet. Start the conversation.</p>}
                </div>
                <form className="flex items-end gap-3 border-t border-white/10 p-4" onSubmit={sendMessage}>
                  <label className="sr-only" htmlFor="message-body">Your message</label>
                  <textarea id="message-body" className="max-h-36 min-h-11 flex-1 resize-y rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={5000} rows={1} placeholder="Write a message…" required />
                  <button className="rounded-full bg-lime px-5 py-3 text-sm font-bold text-ink disabled:opacity-50" disabled={!socketConnected || !draft.trim()}>Send</button>
                </form>
              </>
            ) : (
              <div className="grid flex-1 place-items-center px-6 text-center">
                <p className="max-w-sm text-sm leading-6 text-white/45">Choose a conversation or find a musician to start a private chat.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
