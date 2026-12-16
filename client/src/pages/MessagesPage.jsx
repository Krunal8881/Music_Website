import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import { MessageCircle, Search, Send, ShieldCheck } from "lucide-react";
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

function getInitials(name) {
  return (name || "Musician")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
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
  const messagesLogRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);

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

  useEffect(() => {
    const log = messagesLogRef.current;
    if (page === 1 && log && shouldAutoScrollRef.current) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messages, page]);

  function selectConversation(conversationId) {
    shouldAutoScrollRef.current = true;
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
  const otherParticipantName = otherParticipant?.name || "Musician";

  return (
    <main className="messages-page min-h-screen bg-ink px-4 py-6 text-white sm:px-7">
      <div className="mx-auto max-w-7xl">
        <header className="messages-topbar flex items-center justify-between border-b border-white/10 pb-5">
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/projects">Projects</Link>
            <Link className="text-white/55 hover:text-white" to="/profile">Profile</Link>
          </nav>
        </header>
        <section className="messages-intro">
          <div>
            <p className="messages-eyebrow">One-to-one</p>
            <h1>Messages</h1>
          </div>
          <p className={`messages-connection${socketConnected ? " is-connected" : ""}`} role="status" aria-live="polite">
            <ShieldCheck aria-hidden="true" size={16} />
            <span>{socketConnected ? "Secure connection active" : "Connecting securely…"}</span>
          </p>
        </section>

        {error && <p className="messages-alert" role="alert">{error}</p>}
        {notice && <p className="messages-notice" role="status">{notice}</p>}

        <div className="messages-layout">
          <aside className="messages-sidebar">
            <form className="messages-search" onSubmit={searchMusicians}>
              <label className="sr-only" htmlFor="message-search">Find a musician</label>
              <span className="messages-search-icon" aria-hidden="true"><Search size={17} /></span>
              <input
                id="message-search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Start a conversation"
                maxLength={80}
              />
              <button disabled={isSearching} type="submit">{isSearching ? "…" : "Find"}</button>
            </form>
            {searchResults.length > 0 && (
              <div className="messages-search-results">
                {searchResults.map((candidate) => (
                  <button
                    className="messages-search-result"
                    key={candidate.id}
                    onClick={() => startConversation(candidate.id)}
                    type="button"
                  >
                    <span className="messages-avatar">{getInitials(candidate.name)}</span>
                    <span className="messages-result-copy">
                      <span>{candidate.name}</span>
                      <span>{candidate.role}</span>
                    </span>
                    <MessageCircle aria-hidden="true" size={16} />
                  </button>
                ))}
              </div>
            )}
            <div className="messages-list-heading">
              <h2>Your conversations</h2>
              <span>{conversations.length}</span>
            </div>
            {isLoadingConversations ? (
              <p className="messages-sidebar-state">Loading conversations…</p>
            ) : conversations.length ? (
              <div className="messages-conversation-list">
                {conversations.map((conversation) => {
                  const person = getOtherParticipant(conversation, user.id);
                  const personName = person?.name || "Musician";
                  return (
                    <button
                      aria-current={selectedId === conversation._id ? "true" : undefined}
                      className={`messages-conversation${selectedId === conversation._id ? " is-selected" : ""}`}
                      key={conversation._id}
                      onClick={() => selectConversation(conversation._id)}
                      type="button"
                    >
                      <span className="messages-avatar">{getInitials(personName)}</span>
                      <span className="messages-conversation-copy">
                        <span>{personName}</span>
                        <span>{person?.role || "Collaborator"}</span>
                      </span>
                      {selectedId === conversation._id && <span className="messages-selected-indicator" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="messages-sidebar-state">No conversations yet. Search for a musician to say hello.</p>
            )}
          </aside>

          <section className="messages-chat-panel">
            {selectedConversation ? (
              <>
                <header className="messages-chat-header">
                  <span className="messages-avatar is-large">{getInitials(otherParticipantName)}</span>
                  <div className="messages-chat-person">
                    <Link to={otherParticipant ? `/musicians/${getId(otherParticipant)}` : "/musicians"}>
                      {otherParticipantName}
                    </Link>
                    <p>{otherParticipant?.role || "Private conversation"}</p>
                  </div>
                  <span className="messages-chat-private"><ShieldCheck aria-hidden="true" size={15} /> Private chat</span>
                </header>
                <div
                  className="messages-log"
                  onScroll={(event) => {
                    const log = event.currentTarget;
                    shouldAutoScrollRef.current =
                      log.scrollHeight - log.clientHeight - log.scrollTop < 72;
                  }}
                  ref={messagesLogRef}
                  role="log"
                  aria-label="Conversation messages"
                  aria-live="polite"
                >
                  {page < totalPages && (
                    <button className="messages-load-older" disabled={isLoadingMessages} onClick={() => setPage((current) => current + 1)}>
                      {isLoadingMessages ? "Loading…" : "Load older messages"}
                    </button>
                  )}
                  {messages.map((message) => {
                    const senderId = getId(message.sender);
                    const isOwnMessage = senderId === user.id;
                    return (
                      <div className={`messages-row${isOwnMessage ? " is-own" : ""}`} key={message._id}>
                        <article className={`message-bubble${isOwnMessage ? " is-own" : ""}`}>
                          {!isOwnMessage && <p className="message-sender">{message.sender?.name || otherParticipantName}</p>}
                          <p className="message-body">{message.body}</p>
                          <time dateTime={message.createdAt}>
                            {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </time>
                        </article>
                      </div>
                    );
                  })}
                  {isLoadingMessages && messages.length === 0 && <p className="messages-log-state">Loading messages…</p>}
                  {!isLoadingMessages && messages.length === 0 && <p className="messages-log-state">No messages yet. Start the conversation.</p>}
                </div>
                <form className="messages-composer" onSubmit={sendMessage}>
                  <label className="sr-only" htmlFor="message-body">Your message</label>
                  <textarea
                    id="message-body"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (
                        event.key !== "Enter" ||
                        event.shiftKey ||
                        event.nativeEvent.isComposing
                      ) {
                        return;
                      }
                      event.preventDefault();
                      if (!draft.trim() || !socketConnected || !selectedId) return;
                      event.currentTarget.form?.requestSubmit();
                    }}
                    maxLength={5000}
                    rows={1}
                    placeholder="Write a message…"
                    required
                  />
                  <button disabled={!socketConnected || !draft.trim()}>
                    <span>Send</span>
                    <Send aria-hidden="true" size={16} />
                  </button>
                </form>
              </>
            ) : (
              <div className="messages-empty-state">
                <span><MessageCircle aria-hidden="true" size={25} /></span>
                <h2>Your next collaboration starts here</h2>
                <p>Choose a conversation or find a musician to start a private chat.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
