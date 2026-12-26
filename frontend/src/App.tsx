
import { useEffect, useState } from "react";

type Message = {
  role: "user" | "assistant";
  text: string;
};

type FAQ = {
  id: number;
  question: string;
  answer: string;
};

type Analytics = {
  total_faqs: number;
  total_questions: number;
  answered: number;
  unanswered: number;
};

function App() {
  const [active, setActive] = useState("Overview");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // SETTINGS
  const [appName, setAppName] = useState(
    localStorage.getItem("appName") || "QueryNest AI"
  );

  const [adminName, setAdminName] = useState(
    localStorage.getItem("adminName") || "Admin User"
  );

  const [welcomeMessage, setWelcomeMessage] = useState(
    localStorage.getItem("welcomeMessage") ||
      "Hello! Welcome to QueryNest AI"
  );

  const [analytics, setAnalytics] = useState<Analytics>({
    total_faqs: 0,
    total_questions: 0,
    answered: 0,
    unanswered: 0,
  });

  const [loading, setLoading] = useState(false);
  const [editingFAQId, setEditingFAQId] = useState<number | null>(null);

  const menu = [
    "Overview",
    "AI Chatbot",
    "FAQ Management",
    "Knowledge Base",
    "Analytics",
    "Settings",
  ];

  // SAVE SETTINGS
  function saveSettings() {
    const newAppName = appName.trim();
    const newAdminName = adminName.trim();
    const newWelcomeMessage = welcomeMessage.trim();

    if (!newAppName || !newAdminName || !newWelcomeMessage) {
      alert("Please fill in all settings.");
      return;
    }

    localStorage.setItem("appName", newAppName);
    localStorage.setItem("adminName", newAdminName);
    localStorage.setItem("welcomeMessage", newWelcomeMessage);

    setAppName(newAppName);
    setAdminName(newAdminName);
    setWelcomeMessage(newWelcomeMessage);

    alert("Settings saved successfully!");
  }

  // LOAD FAQs
  async function loadFAQs() {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/faqs");

      if (!response.ok) {
        throw new Error("Could not load FAQs");
      }

      const data = await response.json();
      setFaqs(data);
    } catch (error) {
      console.error("FAQ loading error:", error);
    }
  }

  // LOAD ANALYTICS
  async function loadAnalytics() {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/analytics");

      if (!response.ok) {
        throw new Error("Could not load analytics");
      }

      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error("Analytics loading error:", error);
    }
  }

  // LOAD DATA WHEN APP OPENS
  useEffect(() => {
    loadFAQs();
    loadAnalytics();
  }, []);

  // ADD OR UPDATE FAQ
  async function saveFAQ() {
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      alert("Please enter both question and answer.");
      return;
    }

    const isEditing = editingFAQId !== null;

    try {
      const url = isEditing
        ? `http://127.0.0.1:8000/api/faqs/${editingFAQId}`
        : "http://127.0.0.1:8000/api/faqs";

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: faqQuestion.trim(),
          answer: faqAnswer.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Could not save FAQ");
      }

      setFaqQuestion("");
      setFaqAnswer("");
      setEditingFAQId(null);

      await loadFAQs();
      await loadAnalytics();

      alert(
        isEditing
          ? "FAQ updated successfully!"
          : "FAQ added successfully!"
      );
    } catch (error) {
      console.error("FAQ save error:", error);
      alert("Could not save FAQ. Check backend connection.");
    }
  }

  // START EDITING
  function startEditFAQ(faq: FAQ) {
    setEditingFAQId(faq.id);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // CANCEL EDITING
  function cancelEditFAQ() {
    setEditingFAQId(null);
    setFaqQuestion("");
    setFaqAnswer("");
  }

  // DELETE FAQ
  async function deleteFAQ(faqId: number) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this FAQ?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/faqs/${faqId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Could not delete FAQ");
      }

      await loadFAQs();
      await loadAnalytics();

      alert("FAQ deleted successfully!");
    } catch (error) {
      console.error("FAQ deletion error:", error);
      alert("Could not delete FAQ.");
    }
  }

  // CHATBOT
  async function sendMessage() {
    const text = question.trim();

    if (!text || loading) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", text },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ question: text }),
        }
      );

      if (!response.ok) {
        throw new Error("Backend request failed");
      }

      const data = await response.json();

      setMessages((previous) => [
        ...previous,
        { role: "assistant", text: data.answer },
      ]);

      await loadAnalytics();
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: "Sorry! Cannot connect to the backend. Please check whether the Python server is running.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const filteredFAQs = faqs.filter((faq) =>
    (faq.question + " " + faq.answer)
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">{appName}</h2>

        <p className="menu-title">WORKSPACE</p>

        {menu.map((item) => (
          <button
            key={item}
            className={
              active === item
                ? "menu-item selected"
                : "menu-item"
            }
            onClick={() => {
              setActive(item);

              if (item === "Analytics") {
                loadAnalytics();
              }
            }}
          >
            {item}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="avatar">Q</div>
          <div>
            <strong>{adminName}</strong>
            <small>Administrator</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="welcome">
              WORKSPACE / {active.toUpperCase()}
            </p>
            <h1>{active}</h1>
          </div>

          <div className="status">● System Online</div>
        </header>

        {/* FAQ MANAGEMENT */}
        {active === "FAQ Management" ? (
          <section className="panel page-panel">
            <h2>FAQ Management</h2>
            <p>Add and manage your knowledge base questions.</p>

            <div style={{ marginTop: "25px" }}>
              <input
                value={faqQuestion}
                onChange={(event) => setFaqQuestion(event.target.value)}
                placeholder="Enter your question"
                style={{
                  width: "100%",
                  padding: "12px",
                  marginBottom: "12px",
                }}
              />

              <textarea
                value={faqAnswer}
                onChange={(event) => setFaqAnswer(event.target.value)}
                placeholder="Enter the answer"
                style={{
                  width: "100%",
                  padding: "12px",
                  minHeight: "100px",
                }}
              />

              <button className="primary-btn" onClick={saveFAQ}>
                {editingFAQId !== null ? "Update FAQ" : "+ Add FAQ"}
              </button>

              {editingFAQId !== null && (
                <button
                  className="action-btn"
                  onClick={cancelEditFAQ}
                  style={{ marginLeft: "10px" }}
                >
                  Cancel
                </button>
              )}
            </div>

            <h3 style={{ marginTop: "30px" }}>
              Saved FAQs ({faqs.length})
            </h3>

            {faqs.length === 0 ? (
              <p>No FAQs added yet.</p>
            ) : (
              faqs.map((faq) => (
                <div
                  className="panel"
                  key={faq.id}
                  style={{ marginTop: "15px" }}
                >
                  <h3>{faq.question}</h3>
                  <p>{faq.answer}</p>

                  <button
                    className="primary-btn"
                    onClick={() => startEditFAQ(faq)}
                  >
                    Edit FAQ
                  </button>

                  <button
                    className="action-btn"
                    onClick={() => deleteFAQ(faq.id)}
                    style={{ marginLeft: "10px" }}
                  >
                    Delete FAQ
                  </button>
                </div>
              ))
            )}
          </section>
        ) : active === "AI Chatbot" ? (
          /* AI CHATBOT */
          <section className="chat-panel">
            <div className="chat-heading">
              <div className="chat-avatar">✦</div>

              <div>
                <h2>{appName} Assistant</h2>
                <p>Your intelligent knowledge assistant</p>
              </div>

              <span className="chat-online">Online</span>
            </div>

            <div className="chat-messages">
              {messages.length === 0 ? (
                <div className="chat-empty">
                  <div className="big-star">✦</div>
                  <h2>{welcomeMessage}</h2>
                  <p>Ask a question to start a conversation.</p>

                  <div className="suggestions">
                    <button
                      onClick={() => setQuestion("What can you help me with?")}
                    >
                      What can you help me with?
                    </button>

                    <button
                      onClick={() => setQuestion("How does QueryNest work?")}
                    >
                      How does QueryNest work?
                    </button>
                  </div>
                </div>
              ) : (
                messages.map((message, index) => (
                  <div
                    key={index}
                    className={`message-row ${message.role}`}
                  >
                    <div className="message-bubble">
                      <small>
                        {message.role === "user" ? "You" : appName}
                      </small>
                      <p>{message.text}</p>
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="message-row assistant">
                  <div className="message-bubble">
                    <small>{appName}</small>
                    <p>Connecting to backend...</p>
                  </div>
                </div>
              )}
            </div>

            <div className="chat-input-area">
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") sendMessage();
                }}
                placeholder="Type your question here..."
                disabled={loading}
              />

              <button onClick={sendMessage} disabled={loading}>
                {loading ? "Sending..." : "Send ↑"}
              </button>
            </div>

            <p className="chat-note">
              Connected to QueryNest Python Backend
            </p>
          </section>
        ) : active === "Knowledge Base" ? (
          /* KNOWLEDGE BASE */
          <section className="panel page-panel">
            <h2>Knowledge Base</h2>
            <p>Search and explore all your saved FAQs.</p>

            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search questions or answers..."
              style={{
                width: "100%",
                padding: "12px",
                marginTop: "20px",
                marginBottom: "20px",
              }}
            />

            <h3>Knowledge Entries ({filteredFAQs.length})</h3>

            {filteredFAQs.length === 0 ? (
              <p>No matching knowledge entries found.</p>
            ) : (
              filteredFAQs.map((faq) => (
                <div
                  className="panel"
                  key={faq.id}
                  style={{ marginTop: "15px" }}
                >
                  <h3>{faq.question}</h3>
                  <p>{faq.answer}</p>
                </div>
              ))
            )}
          </section>
        ) : active === "Analytics" ? (
          /* ANALYTICS */
          <>
            <section className="hero">
              <div>
                <p className="hero-label">QUERYNEST PERFORMANCE</p>
                <h2>Analytics Dashboard</h2>
                <p>Monitor questions, answers and your knowledge base.</p>

                <button className="primary-btn" onClick={loadAnalytics}>
                  Refresh Analytics ↻
                </button>
              </div>

              <div className="hero-icon">↗</div>
            </section>

            <h2 className="section-title">Analytics Overview</h2>

            <section className="stats">
              <div className="stat-card">
                <span>Total FAQs</span>
                <h2>{analytics.total_faqs}</h2>
                <small>Knowledge entries</small>
              </div>

              <div className="stat-card">
                <span>Total Questions</span>
                <h2>{analytics.total_questions}</h2>
                <small>Questions received</small>
              </div>

              <div className="stat-card">
                <span>Answered</span>
                <h2>{analytics.answered}</h2>
                <small>Successfully answered</small>
              </div>

              <div className="stat-card">
                <span>Unanswered</span>
                <h2>{analytics.unanswered}</h2>
                <small>Questions needing attention</small>
              </div>
            </section>

            <section className="bottom-grid">
              <div className="panel">
                <h3>Answer Performance</h3>
                <p>
                  {analytics.total_questions === 0
                    ? "No questions have been received yet."
                    : `Answered ${analytics.answered} out of ${analytics.total_questions} questions.`}
                </p>
              </div>

              <div className="panel">
                <h3>Knowledge Base Status</h3>
                <p>
                  Your knowledge base contains {analytics.total_faqs} saved FAQs.
                </p>
              </div>
            </section>
          </>
        ) : active === "Settings" ? (
          /* SETTINGS */
          <section className="panel page-panel">
            <h2>Settings</h2>
            <p>Manage your QueryNest AI application settings.</p>

            <div style={{ marginTop: "25px", maxWidth: "600px" }}>
              <label>Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(event) => setAppName(event.target.value)}
                placeholder="Enter application name"
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px",
                  marginTop: "8px",
                  marginBottom: "20px",
                }}
              />

              <label>Admin Profile Name</label>
              <input
                type="text"
                value={adminName}
                onChange={(event) => setAdminName(event.target.value)}
                placeholder="Enter admin name"
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px",
                  marginTop: "8px",
                  marginBottom: "20px",
                }}
              />

              <label>Chatbot Welcome Message</label>
              <textarea
                value={welcomeMessage}
                onChange={(event) => setWelcomeMessage(event.target.value)}
                placeholder="Enter welcome message"
                style={{
                  display: "block",
                  width: "100%",
                  padding: "12px",
                  marginTop: "8px",
                  marginBottom: "20px",
                  minHeight: "100px",
                }}
              />

              <button className="primary-btn" onClick={saveSettings}>
                Save Settings
              </button>
            </div>
          </section>
        ) : (
          /* OVERVIEW */
          <>
            <section className="hero">
              <div>
                <p className="hero-label">
                  INTELLIGENT KNOWLEDGE ASSISTANT
                </p>

                <h2>Welcome to {appName}</h2>

                <p>
                  Manage knowledge, answer questions and understand your users.
                </p>

                <button
                  className="primary-btn"
                  onClick={() => setActive("AI Chatbot")}
                >
                  Open AI Chatbot →
                </button>
              </div>

              <div className="hero-icon">✦</div>
            </section>

            <h2 className="section-title">Workspace Overview</h2>

            <section className="stats">
              <div className="stat-card">
                <span>Total FAQs</span>
                <h2>{analytics.total_faqs}</h2>
                <small>Knowledge entries</small>
              </div>

              <div className="stat-card">
                <span>Total Questions</span>
                <h2>{analytics.total_questions}</h2>
                <small>Questions received</small>
              </div>

              <div className="stat-card">
                <span>Answered</span>
                <h2>{analytics.answered}</h2>
                <small>Successfully answered</small>
              </div>

              <div className="stat-card">
                <span>Unanswered</span>
                <h2>{analytics.unanswered}</h2>
                <small>Need attention</small>
              </div>
            </section>

            <section className="bottom-grid">
              <div className="panel">
                <h3>Recent Activity</h3>

                <div className="activity">
                  <span className="activity-dot"></span>
                  <div>
                    <strong>Knowledge base updated</strong>
                    <small>Recently</small>
                  </div>
                </div>

                <div className="activity">
                  <span className="activity-dot"></span>
                  <div>
                    <strong>New questions received</strong>
                    <small>Today</small>
                  </div>
                </div>

                <div className="activity">
                  <span className="activity-dot"></span>
                  <div>
                    <strong>FAQ entries managed</strong>
                    <small>Today</small>
                  </div>
                </div>
              </div>

              <div className="panel">
                <h3>Quick Actions</h3>

                <button
                  className="action-btn"
                  onClick={() => setActive("AI Chatbot")}
                >
                  ✦ Try AI Chatbot
                </button>

                <button
                  className="action-btn"
                  onClick={() => setActive("FAQ Management")}
                >
                  ＋ Manage FAQs
                </button>

                <button
                  className="action-btn"
                  onClick={() => {
                    setActive("Analytics");
                    loadAnalytics();
                  }}
                >
                  ↗ View Analytics
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
